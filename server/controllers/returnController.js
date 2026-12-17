const returnService = require('../services/returnService');
const db=require('../config/db');
const PDFDocument=require('pdfkit');
const isStaff=user=>(user.roles||[]).some(r=>['administrator','librarian'].includes(r));

const ReturnController = {
  async list(req, res, next) {
    try {
      const result = await returnService.list({
        page: req.query.page, limit: req.query.limit, search: req.query.search || '', user_id: isStaff(req.session.user)?(req.query.user_id||''):req.session.user.user_id
      }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const ret = await returnService.get(parseInt(req.params.id), req.session.user);
      if(!isStaff(req.session.user)&&Number(ret.user_id)!==Number(req.session.user.user_id))return res.status(403).json({success:false,message:'You can only view your own return history'});
      res.json({ success: true, ret });
    } catch (err) { next(err); }
  },
  async receipt(req,res,next){try{const ret=await returnService.get(Number(req.params.id),req.session.user);if(!isStaff(req.session.user)&&Number(ret.user_id)!==Number(req.session.user.user_id))return res.status(403).json({success:false,message:'You can only view your own return receipt'});const [rows]=await db.query(`SELECT r.receipt_number,r.return_date,r.condition,r.missing_components,r.fine_applied,br.transaction_number,u.first_name,u.last_name,b.title,bc.copy_code FROM returns r JOIN borrowings br ON br.borrowing_id=r.borrowing_id JOIN users u ON u.user_id=br.user_id LEFT JOIN borrowing_items bi ON bi.borrowing_item_id=r.return_item_id LEFT JOIN book_copies bc ON bc.copy_id=bi.copy_id LEFT JOIN books b ON b.book_id=bc.book_id WHERE r.return_id=?`,[req.params.id]);const receipt=rows[0];if(!receipt)return res.status(404).json({success:false,message:'Return receipt not found'});res.type('application/pdf').attachment(`${receipt.receipt_number}.pdf`);const pdf=new PDFDocument({margin:48});pdf.pipe(res);pdf.fillColor('#147d55').fontSize(20).text('Library return receipt');pdf.moveDown();pdf.fillColor('#26382f').fontSize(11).text(`Receipt: ${receipt.receipt_number}`);pdf.text(`Transaction: ${receipt.transaction_number}`);pdf.text(`Member: ${receipt.first_name} ${receipt.last_name}`);pdf.text(`Returned: ${new Date(receipt.return_date).toLocaleString()}`);pdf.text(`Title: ${receipt.title||'Catalog item'}`);pdf.text(`Copy: ${receipt.copy_code||'—'}`);pdf.text(`Condition at return: ${receipt.condition||'—'}`);pdf.text(`Missing components: ${receipt.missing_components?'Yes':'No'}`);pdf.text(`Fine applied: ${Number(receipt.fine_applied||0).toFixed(2)}`);pdf.end()}catch(error){next(error)}},
  async create(req, res, next) {
    try {
      const result = await returnService.create(req.body, req.session.user);
      res.json({ success: true, message: 'Return processed', ...result });
    } catch (err) { next(err); }
  }
};

module.exports = ReturnController;
