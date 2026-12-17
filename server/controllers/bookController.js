const bookService = require('../services/bookService');
const copyService = require('../services/copyService');
const { validationResult } = require('express-validator');
const QRCode = require('qrcode');
const ExcelJS=require('exceljs');
const fs=require('fs');

function handleErrors(res, next, err) {
  if (err) return next(err);
}

const BookController = {
  async importCatalog(req,res,next){try{if(!req.file)return res.status(400).json({success:false,message:'Select a CSV or XLSX file'});const ext=require('path').extname(req.file.originalname).toLowerCase();const workbook=new ExcelJS.Workbook();if(ext==='.csv')await workbook.csv.readFile(req.file.path);else await workbook.xlsx.readFile(req.file.path);const sheet=workbook.worksheets[0];if(!sheet||sheet.rowCount<2)return res.status(400).json({success:false,message:'Import sheet needs headings and at least one title'});if(sheet.rowCount>1001)return res.status(400).json({success:false,message:'Import is limited to 1000 titles per file'});const headers=sheet.getRow(1).values.slice(1).map(x=>String(x||'').trim().toLowerCase());if(!headers.includes('title'))return res.status(400).json({success:false,message:'Required column: title'});let imported=0,skipped=0;const errors=[];for(let n=2;n<=sheet.rowCount;n++){const values=sheet.getRow(n).values.slice(1);if(values.every(x=>x==null||String(x).trim()===''))continue;const row=Object.fromEntries(headers.map((key,i)=>[key,String(values[i]??'').trim()]));try{if(!row.title)throw Object.assign(new Error('Title is required'),{status:400});const data={...row};if(row.category){const [[category]]=await require('../config/db').query(`SELECT category_id FROM categories WHERE is_active=1 AND (name=? OR code=?) LIMIT 1`,[row.category,row.category]);if(!category)throw Object.assign(new Error(`Category not found: ${row.category}`),{status:400});data.category_id=category.category_id}if(row.publisher){const [[publisher]]=await require('../config/db').query(`SELECT publisher_id FROM publishers WHERE is_active=1 AND name=? LIMIT 1`,[row.publisher]);if(!publisher)throw Object.assign(new Error(`Publisher not found: ${row.publisher}`),{status:400});data.publisher_id=publisher.publisher_id}for(const key of ['publication_year','number_of_pages','acquisition_cost'])if(data[key]==='')delete data[key];await bookService.create(data,req.session.user);imported++}catch(error){skipped++;errors.push({row:n,message:error.message})}}res.json({success:true,imported,skipped,errors})}catch(error){next(error)}finally{if(req.file)fs.promises.unlink(req.file.path).catch(()=>{})}},
  async list(req, res, next) {
    try {
      const filters = {
        page: req.query.page, limit: req.query.limit, search: req.query.search || '',
        category: req.query.category || '', status: req.query.status || '', available: req.query.available,
        author:req.query.author||'',publisher:req.query.publisher||'',subject:req.query.subject||'',edition:req.query.edition||'',year:req.query.year||'',language:req.query.language||'',tag:req.query.tag||'',sort:req.query.sort||'newest',order:req.query.order||'desc'
      };
      const result = await bookService.list(filters, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const book = await bookService.get(parseInt(req.params.id), req.session.user);
      res.json({ success: true, book });
    } catch (err) { next(err); }
  },
  async create(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const book = await bookService.create(req.body, req.session.user);
      res.status(201).json({ success: true, message: 'Book created', book });
    } catch (err) { next(err); }
  },
  async update(req, res, next) {
    try {
      const book = await bookService.update(parseInt(req.params.id), req.body, req.session.user);
      res.json({ success: true, message: 'Book updated', book });
    } catch (err) { next(err); }
  },
  async remove(req, res, next) {
    try {
      await bookService.remove(parseInt(req.params.id), req.session.user);
      res.json({ success: true, message: 'Book deleted' });
    } catch (err) { next(err); }
  },
  async archive(req, res, next) {
    try {
      const book = await bookService.archive(parseInt(req.params.id), req.session.user);
      res.json({ success: true, message: 'Book archived', book });
    } catch (err) { next(err); }
  },
  async setAuthors(req, res, next) {
    try {
      await bookService.setAuthors(parseInt(req.params.id), req.body.author_ids || [], req.session.user);
      res.json({ success: true, message: 'Authors updated' });
    } catch (err) { next(err); }
  },
  async setTags(req, res, next) {
    try {
      await bookService.setTags(parseInt(req.params.id), req.body.tags || [], req.session.user);
      res.json({ success: true, message: 'Tags updated' });
    } catch (err) { next(err); }
  },
  async searchSuggestions(req, res, next) {
    try {
      const suggestions = await bookService.searchSuggestions(req.query.q || '');
      res.json({ success: true, suggestions });
    } catch (err) { next(err); }
  },
  async copyList(req, res, next) {
    try {
      const filters = { page: req.query.page, limit: req.query.limit, book_id: req.params.bookId,
        status: req.query.status || '', condition: req.query.condition || '' };
      const result = await copyService.list(filters, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async copyInventory(req, res, next) {
    try {
      const result = await copyService.list({ page: req.query.page, limit: req.query.limit, book_id: req.query.book_id || '', status: req.query.status || '', condition: req.query.condition || '' }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async copyLookup(req,res,next){try{const code=String(req.params.code||'').trim();const [rows]=await require('../config/db').query(`SELECT bc.copy_id,bc.copy_code,bc.barcode,bc.status,bc.condition,bc.book_id,b.title AS book_title,bi.borrowing_item_id,bi.borrowing_id FROM book_copies bc JOIN books b ON b.book_id=bc.book_id LEFT JOIN borrowing_items bi ON bi.copy_id=bc.copy_id AND bi.status IN ('issued','overdue') WHERE bc.copy_code=? OR bc.barcode=? LIMIT 1`,[code,code]);if(!rows.length)return res.status(404).json({success:false,message:'No copy matches that barcode'});res.json({success:true,copy:rows[0]})}catch(error){next(error)}},
  async copyConditionHistory(req,res,next){try{const id=Number(req.params.copyId);const copy=await copyService.get(id,req.session.user);res.json({success:true,copy,history:await copyService.conditionHistory(id)})}catch(error){next(error)}},
  async copyCreate(req, res, next) {
    try {
      const copy = await copyService.create({ ...req.body, book_id: parseInt(req.params.bookId) }, req.session.user);
      res.status(201).json({ success: true, copy });
    } catch (err) { next(err); }
  },
  async copyUpdate(req, res, next) {
    try {
      const copy = await copyService.update(parseInt(req.params.copyId), req.body, req.session.user);
      res.json({ success: true, copy });
    } catch (err) { next(err); }
  },
  async copyRemove(req, res, next) {
    try {
      await copyService.remove(parseInt(req.params.copyId), req.session.user);
      res.json({ success: true, message: 'Copy removed' });
    } catch (err) { next(err); }
  },
  async copyStatus(req, res, next) {
    try {
      const copy = await copyService.updateStatus(parseInt(req.params.copyId), req.body.status, req.session.user);
      res.json({ success: true, copy });
    } catch (err) { next(err); }
  },
  async copyQr(req,res,next) {
    try {
      const copy=await copyService.get(parseInt(req.params.copyId),req.session.user);
      const image=await QRCode.toBuffer(copy.qr_code_data||copy.barcode||copy.copy_code,{type:'png',width:360,margin:2});
      res.type('png').send(image);
    } catch(err) { next(err); }
  },
  async generateCopies(req, res, next) {
    try {
      const copies = await copyService.generateCopies(parseInt(req.params.bookId), parseInt(req.body.count) || 1, parseInt(req.body.start_num) || 1, req.session.user);
      res.json({ success: true, copies });
    } catch (err) { next(err); }
  }
};

module.exports = BookController;
