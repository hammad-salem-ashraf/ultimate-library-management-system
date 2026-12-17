const borrowingService = require('../services/borrowingService');
const PDFDocument=require('pdfkit');
const isStaff = (user) => (user.roles || []).some((role) => ['administrator','librarian'].includes(role));

const BorrowingController = {
  async list(req, res, next) {
    try {
      const result = await borrowingService.list({
        page: req.query.page, limit: req.query.limit, search: req.query.search || '',
        status: req.query.status || '', user_id: isStaff(req.session.user) ? (req.query.user_id || '') : req.session.user.user_id
      }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const borrowing = await borrowingService.get(parseInt(req.params.id), req.session.user);
      if (!isStaff(req.session.user) && borrowing.user_id !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only view your own borrowing history' });
      res.json({ success: true, borrowing });
    } catch (err) { next(err); }
  },
  async receipt(req,res,next){try{const borrowing=await borrowingService.get(parseInt(req.params.id),req.session.user);if(!isStaff(req.session.user)&&Number(borrowing.user_id)!==Number(req.session.user.user_id))return res.status(403).json({success:false,message:'You can only view your own borrowing receipt'});const [rows]=await require('../config/db').query(`SELECT bi.due_date,bi.status,bc.copy_code,b.title FROM borrowing_items bi JOIN book_copies bc ON bc.copy_id=bi.copy_id JOIN books b ON b.book_id=bc.book_id WHERE bi.borrowing_id=? ORDER BY bi.due_date`,[borrowing.borrowing_id]);const [[member]]=await require('../config/db').query(`SELECT first_name,last_name FROM users WHERE user_id=?`,[borrowing.user_id]);res.type('application/pdf').attachment(`${borrowing.transaction_number}.pdf`);const pdf=new PDFDocument({margin:48});pdf.pipe(res);pdf.fillColor('#147d55').fontSize(20).text('Library borrowing receipt');pdf.moveDown();pdf.fillColor('#26382f').fontSize(11).text(`Transaction: ${borrowing.transaction_number}`);pdf.text(`Member: ${member.first_name} ${member.last_name}`);pdf.text(`Issued: ${new Date(borrowing.borrow_date).toLocaleString()}`);pdf.text(`Due: ${new Date(borrowing.due_date).toLocaleDateString()}`);pdf.moveDown();for(const item of rows)pdf.fontSize(10).text(`${item.title} · Copy ${item.copy_code} · ${item.status} · Due ${new Date(item.due_date).toLocaleDateString()}`);pdf.moveDown().fontSize(9).fillColor('#65736b').text('Keep this receipt for your library records.');pdf.end()}catch(error){next(error)}},
  async create(req, res, next) {
    try {
      const borrowing = await borrowingService.create(req.body, req.session.user);
      res.status(201).json({ success: true, message: 'Book(s) issued', borrowing });
    } catch (err) { next(err); }
  },
  async updateStatus(req, res, next) {
    try {
      const borrowing = await borrowingService.updateStatus(parseInt(req.params.id), req.body.status, req.body.notes, req.session.user);
      res.json({ success: true, message: `Borrowing ${req.body.status}`, borrowing });
    } catch (err) { next(err); }
  }
};

module.exports = BorrowingController;
