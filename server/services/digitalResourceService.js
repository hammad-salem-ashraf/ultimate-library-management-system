const db = require('../config/db');
const path = require('path');
const Audit = require('./auditService');

const privileged = (user) => (user?.roles||[]).some(r=>['administrator','librarian'].includes(r));
const allowedFor = (access,user) => access==='public' || Boolean(user) && (access==='registered' || access==='staff_only' && (user.roles||[]).some(r=>['staff','librarian','administrator'].includes(r)) || access==='restricted' && privileged(user));

exports.list = async (user,{page=1,limit=20,search='',category=''}={}) => {
  const p=Math.max(1,Number.parseInt(page,10)||1),l=Math.min(100,Math.max(1,Number.parseInt(limit,10)||20)),offset=(p-1)*l;
  const access=user?.roles||[];
  const clauses=[`dr.status='active'`];
  const params=[];
  if(!privileged(user)){
    const allowed=access.includes('staff')?['public','registered','staff_only']:['public','registered'];
    clauses.push(`dr.access_level IN (${allowed.map(()=>'?').join(',')})`);params.push(...allowed);
  }
  if(search){clauses.push(`(dr.title LIKE ? OR dr.author LIKE ? OR dr.description LIKE ? OR dr.isbn LIKE ? OR dr.doi LIKE ?)`);const q=`%${search}%`;params.push(q,q,q,q,q)}
  if(category){clauses.push('dr.resource_category_id=?');params.push(category)}
  const [rows]=await db.query(`SELECT dr.resource_id,dr.title,dr.description,dr.author,dr.publisher,dr.publication_year,dr.isbn,dr.doi,dr.file_type,dr.file_size,dr.access_level,dr.download_count,dr.view_count,dr.created_at,rc.name AS category_name FROM digital_resources dr LEFT JOIN resource_categories rc ON rc.resource_category_id=dr.resource_category_id WHERE ${clauses.join(' AND ')} ORDER BY dr.created_at DESC LIMIT ? OFFSET ?`,[...params,l,offset]);
  return {resources:rows,pagination:{page:p,limit:l}};
};

exports.upload = async (data,file,user) => {
  if(!file)throw Object.assign(new Error('Upload file is required'),{status:400});
  if(!data.title?.trim())throw Object.assign(new Error('Resource title is required'),{status:400});
  if(data.access_level&&!['public','registered','staff_only','restricted'].includes(data.access_level))throw Object.assign(new Error('Invalid access level'),{status:400});
  const filePath=`/uploads/${file.filename}`;
  const [result]=await db.query(`INSERT INTO digital_resources (title,description,resource_category_id,author,publisher,publication_year,isbn,doi,file_path,file_type,file_size,access_level,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,[data.title.trim(),data.description||null,data.resource_category_id||null,data.author||null,data.publisher||null,data.publication_year||null,data.isbn||null,data.doi||null,filePath,path.extname(file.originalname).slice(1).toLowerCase(),file.size,data.access_level||'registered',user.user_id]);
  await Audit.log(user.user_id,'DIGITAL_RESOURCE_UPLOAD','digital_resources',result.insertId,null,{title:data.title,file:file.filename});
  return result.insertId;
};

exports.getDownload = async (id,user,ipAddress) => {
  const [[resource]]=await db.query(`SELECT * FROM digital_resources WHERE resource_id=? AND status='active'`,[id]);
  if(!resource)throw Object.assign(new Error('Digital resource not found'),{status:404});
  if(!allowedFor(resource.access_level,user))throw Object.assign(new Error('Your account cannot access this resource'),{status:403});
  await db.query(`INSERT INTO resource_access_logs (resource_id,user_id,access_type,ip_address) VALUES (?,?,'download',?)`,[id,user.user_id,ipAddress||null]);
  await db.query(`INSERT INTO downloads (resource_id,user_id,ip_address) VALUES (?,?,?)`,[id,user.user_id,ipAddress||null]);
  await db.query(`UPDATE digital_resources SET download_count=download_count+1 WHERE resource_id=?`,[id]);
  return resource;
};

exports.archive = async (id,user) => {
  const [result]=await db.query(`UPDATE digital_resources SET status='archived' WHERE resource_id=? AND status='active'`,[id]);
  if(!result.affectedRows)throw Object.assign(new Error('Active resource not found'),{status:404});
  await Audit.log(user.user_id,'DIGITAL_RESOURCE_ARCHIVE','digital_resources',id);
};

exports.categories = async () => { const [rows]=await db.query(`SELECT resource_category_id,name,description FROM resource_categories WHERE is_active=1 ORDER BY name`);return rows; };
