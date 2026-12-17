const User = require('../models/User');
const { validationResult } = require('express-validator');
const bcrypt=require('bcryptjs');
const config=require('../config/config');
const Role=require('../models/Role');
const authService=require('../services/authService');
const db=require('../config/db');
const ExcelJS=require('exceljs');
const fs=require('fs');
const Audit=require('../services/auditService');
const safeUser=user=>{if(!user)return user;const {password_hash,email_verification_token,password_reset_token,password_reset_expires,failed_login_attempts,locked_until,...safe}=user;return safe};

const UserController = {
  async history(req,res,next){try{const id=Number(req.params.id);const user=await User.findById(id);if(!user)return res.status(404).json({success:false,message:'User not found'});const [borrowings]=await db.query(`SELECT borrowing_id,transaction_number,borrow_date,due_date,return_date,status FROM borrowings WHERE user_id=? ORDER BY borrow_date DESC LIMIT 100`,[id]);const [reservations]=await db.query(`SELECT r.reservation_number,b.title,r.reservation_date,r.status FROM reservations r JOIN books b ON b.book_id=r.book_id WHERE r.user_id=? ORDER BY r.reservation_date DESC LIMIT 100`,[id]);const [fines]=await db.query(`SELECT fine_id,fine_type,amount,paid_amount,waived_amount,status,generated_date FROM fines WHERE user_id=? ORDER BY generated_date DESC LIMIT 100`,[id]);const [payments]=await db.query(`SELECT payment_number,amount,status,payment_date,receipt_number FROM payments WHERE user_id=? ORDER BY payment_date DESC LIMIT 100`,[id]);const [activity]=await db.query(`SELECT action,entity_type,entity_id,created_at FROM audit_logs WHERE user_id=? ORDER BY created_at DESC LIMIT 100`,[id]);res.json({success:true,user:{user_id:user.user_id,username:user.username,first_name:user.first_name,last_name:user.last_name},history:{borrowings,reservations,fines,payments,activity}})}catch(e){next(e)}},
  async importUsers(req,res,next){
    try{
      if(!req.file)return res.status(400).json({success:false,message:'Select a CSV or XLSX file'});
      const ext=require('path').extname(req.file.originalname).toLowerCase();if(!['.csv','.xlsx'].includes(ext))return res.status(400).json({success:false,message:'Only CSV and XLSX files are supported'});
      const workbook=new ExcelJS.Workbook();if(ext==='.csv')await workbook.csv.readFile(req.file.path);else await workbook.xlsx.readFile(req.file.path);
      const sheet=workbook.worksheets[0];if(!sheet||sheet.rowCount<2)return res.status(400).json({success:false,message:'Import sheet must contain headings and at least one user row'});
      if(sheet.rowCount>1001)return res.status(400).json({success:false,message:'Import is limited to 1000 users per file'});
      const headers=sheet.getRow(1).values.slice(1).map(v=>String(v||'').trim().toLowerCase());const required=['username','email','password','first_name','last_name'];const missing=required.filter(h=>!headers.includes(h));if(missing.length)return res.status(400).json({success:false,message:`Missing columns: ${missing.join(', ')}`});
      const canAssign=(await User.getUserPermissions(req.session.user.user_id)).includes('users:manage_roles');const [roles]=await db.query(`SELECT role_id,name FROM roles WHERE is_active=1`);const roleMap=Object.fromEntries(roles.map(r=>[r.name,r.role_id]));const c=await db.getConnection();let imported=0,skipped=0;const errors=[];
      try{await c.beginTransaction();for(let n=2;n<=sheet.rowCount;n++){const cells=sheet.getRow(n).values.slice(1);if(cells.every(v=>v===null||v===undefined||String(v).trim()===''))continue;const row=Object.fromEntries(headers.map((h,i)=>[h,cells[i]===undefined||cells[i]===null?'':String(cells[i]).trim()]));if(!row.username||!row.email||!row.first_name||!row.last_name||row.password.length<8){errors.push({row:n,message:'Missing required values or password shorter than eight characters'});skipped++;continue}const roleName=canAssign&&roleMap[row.role_name]?row.role_name:'student';const [dupe]=await c.query(`SELECT user_id FROM users WHERE username=? OR email=? LIMIT 1`,[row.username,row.email]);if(dupe.length){errors.push({row:n,message:'Username or email already exists'});skipped++;continue}const hash=await bcrypt.hash(row.password,config.bcryptSaltRounds);const [created]=await c.query(`INSERT INTO users (username,email,password_hash,first_name,last_name,phone,status,is_verified) VALUES (?,?,?,?,?,?,'active',1)`,[row.username,row.email,hash,row.first_name,row.last_name,row.phone||null]);if(roleMap[roleName])await c.query(`INSERT INTO user_roles (user_id,role_id,assigned_by) VALUES (?,?,?)`,[created.insertId,roleMap[roleName],req.session.user.user_id]);imported++}await c.commit()}catch(e){await c.rollback();throw e}finally{c.release()}
      await Audit.log(req.session.user.user_id,'USERS_BULK_IMPORT','users',null,null,{imported,skipped});res.json({success:true,imported,skipped,errors});
    }catch(e){next(e)}finally{if(req.file)fs.promises.unlink(req.file.path).catch(()=>{})}
  },
  async roles(req,res,next){try{res.json({success:true,roles:await Role.findAll()})}catch(e){next(e)}},
  async list(req, res, next) {
    try {
      const result = await User.findAll({
        page: req.query.page, limit: req.query.limit, search: req.query.search || '', status: req.query.status || ''
      });
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const user = await User.findById(parseInt(req.params.id));
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      res.json({ success: true, user: safeUser(user) });
    } catch (err) { next(err); }
  },
  async create(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const {password,role_name,...data}=req.body;
      const password_hash=await bcrypt.hash(password,config.bcryptSaltRounds);
      const user = await User.create({...data,password_hash});
      const canAssign=(await User.getUserPermissions(req.session.user.user_id)).includes('users:manage_roles');
      const role=await Role.findByName(canAssign?(role_name||'student'):'student');
      if(role)await User.assignRole(user.user_id,role.role_id,req.session.user.user_id);
      const created=await User.findById(user.user_id);
      await Audit.log(req.session.user.user_id,'USER_CREATE','users',user.user_id,null,{username:created.username,email:created.email,roles:created.roles});
      const safe=safeUser(created);
      res.status(201).json({ success: true, message: 'User created', user: safe });
    } catch (err) { next(err); }
  },
  async update(req, res, next) {
    try {
      const user = await User.update(parseInt(req.params.id), req.body);
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_UPDATE','users',user.user_id,null,{fields:Object.keys(req.body)});
      res.json({ success: true, message: 'User updated', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async remove(req, res, next) {
    try {
      const user = await User.archive(parseInt(req.params.id));
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      await Audit.log(req.session.user.user_id,'USER_ARCHIVE','users',user.user_id);
      res.json({ success: true, message: 'User archived' });
    } catch (err) { next(err); }
  },
  async archive(req, res, next) {
    try {
      const user = await User.archive(parseInt(req.params.id));
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_ARCHIVE','users',user.user_id);
      res.json({ success: true, message: 'User archived', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async activate(req, res, next) {
    try {
      const user = await User.activate(parseInt(req.params.id));
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_ACTIVATE','users',user?.user_id);
      res.json({ success: true, message: 'User activated', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async deactivate(req, res, next) {
    try {
      const user = await User.deactivate(parseInt(req.params.id));
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_DEACTIVATE','users',user?.user_id);
      res.json({ success: true, message: 'User deactivated', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async suspend(req, res, next) {
    try {
      const user = await User.suspend(parseInt(req.params.id));
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_SUSPEND','users',user?.user_id);
      res.json({ success: true, message: 'User suspended', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async reactivate(req, res, next) {
    try {
      const user = await User.reactivate(parseInt(req.params.id));
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_REACTIVATE','users',user?.user_id);
      res.json({ success: true, message: 'User reactivated', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async assignRole(req, res, next) {
    try {
      const { role_id } = req.body;
      const user = await User.assignRole(parseInt(req.params.id), parseInt(role_id), req.session.user.user_id);
      if(!user)return res.status(404).json({success:false,message:'User not found'});
      await Audit.log(req.session.user.user_id,'USER_ROLE_ASSIGN','users',user?.user_id,null,{role_id});
      res.json({ success: true, message: 'Role assigned', user:safeUser(user) });
    } catch (err) { next(err); }
  },
  async removeRole(req,res,next){
    try{
      const userId=Number(req.params.id),roleId=Number(req.params.roleId),target=await User.findById(userId),role=await Role.findById(roleId);
      if(!target||!role)return res.status(404).json({success:false,message:'User or role not found'});
      if(role.name==='administrator'){
        if(userId===req.session.user.user_id)return res.status(409).json({success:false,message:'You cannot remove your own administrator role'});
        const [[count]]=await db.query(`SELECT COUNT(DISTINCT u.user_id) AS total FROM users u JOIN user_roles ur ON ur.user_id=u.user_id JOIN roles r ON r.role_id=ur.role_id WHERE r.name='administrator' AND u.status='active'`);
        if(Number(count.total)<=1)return res.status(409).json({success:false,message:'The last active administrator role cannot be removed'});
      }
      const updated=await User.removeRole(userId,roleId);await Audit.log(req.session.user.user_id,'USER_ROLE_REMOVE','users',userId,{role:role.name},null);res.json({success:true,user:safeUser(updated)});
    }catch(e){next(e)}
  },
  async resetPassword(req,res,next) {
    try { const result=await authService.issuePasswordReset(parseInt(req.params.id));res.json(result); }
    catch(err){next(err)}
  }
};

module.exports = UserController;
