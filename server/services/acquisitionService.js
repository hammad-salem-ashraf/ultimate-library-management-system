const db=require('../config/db');
const crypto=require('crypto');
const Audit=require('./auditService');
const isManager=user=>(user.roles||[]).some(r=>['administrator','librarian'].includes(r));

exports.list=async(user,{status='',page=1,limit=20}={})=>{
  const p=Math.max(1,Number.parseInt(page,10)||1),l=Math.min(100,Math.max(1,Number.parseInt(limit,10)||20)),offset=(p-1)*l;
  const params=[];let where='WHERE 1=1';
  if(!isManager(user)){where+=' AND ar.user_id=?';params.push(user.user_id)}
  if(status){where+=' AND ar.status=?';params.push(status)}
  const [rows]=await db.query(`SELECT ar.*,u.username,u.first_name,u.last_name FROM acquisition_requests ar JOIN users u ON u.user_id=ar.user_id ${where} ORDER BY ar.created_at DESC LIMIT ? OFFSET ?`,[...params,l,offset]);
  return {requests:rows,pagination:{page:p,limit:l}};
};

exports.create=async(data,user)=>{
  if(!data.title?.trim())throw Object.assign(new Error('Requested title is required'),{status:400});
  const number=`ACQ-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const [result]=await db.query(`INSERT INTO acquisition_requests (request_number,user_id,title,author,isbn,publisher,publication_year,category,description,justification) VALUES (?,?,?,?,?,?,?,?,?,?)`,[number,user.user_id,data.title.trim(),data.author||null,data.isbn||null,data.publisher||null,data.publication_year||null,data.category||null,data.description||null,data.justification||null]);
  await Audit.log(user.user_id,'ACQUISITION_REQUEST_CREATE','acquisition_requests',result.insertId,null,{title:data.title});
  return {request_id:result.insertId,request_number:number,status:'pending'};
};

exports.updateStatus=async(id,data,user)=>{
  const states=['review','approved','rejected','purchased'];
  if(!states.includes(data.status))throw Object.assign(new Error('Invalid request state'),{status:400});
  const [result]=await db.query(`UPDATE acquisition_requests SET status=?,purchase_decision=?,reviewed_by=?,reviewed_at=NOW(),review_notes=? WHERE request_id=? AND status NOT IN ('cancelled','purchased')`,[data.status,data.status==='approved'||data.status==='purchased'?'approve':data.status==='rejected'?'reject':'pending',user.user_id,data.review_notes||null,id]);
  if(!result.affectedRows)throw Object.assign(new Error('Pending request not found or no longer reviewable'),{status:409});
  await Audit.log(user.user_id,'ACQUISITION_REQUEST_'+data.status.toUpperCase(),'acquisition_requests',id,null,{status:data.status,review_notes:data.review_notes});
  const [[row]]=await db.query(`SELECT * FROM acquisition_requests WHERE request_id=?`,[id]);
  return row;
};

exports.cancel=async(id,user)=>{
  const [result]=await db.query(`UPDATE acquisition_requests SET status='cancelled' WHERE request_id=? AND user_id=? AND status='pending'`,[id,user.user_id]);
  if(!result.affectedRows)throw Object.assign(new Error('Only your pending requests can be cancelled'),{status:409});
};
