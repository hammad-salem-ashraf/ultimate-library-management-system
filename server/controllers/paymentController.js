const paymentService = require('../services/paymentService');
const PDFDocument=require('pdfkit');

const PaymentController = {
  async list(req, res, next) {
    try {
      const result = await paymentService.list({
        page: req.query.page, limit: req.query.limit, status: req.query.status || '', user_id: req.query.user_id || ''
      }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async listMine(req, res, next) {
    try {
      const result = await paymentService.list({ page: req.query.page, limit: req.query.limit, status: req.query.status || '', user_id: req.session.user.user_id }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const payment = await paymentService.get(parseInt(req.params.id), req.session.user);
      res.json({ success: true, payment });
    } catch (err) { next(err); }
  },
  async receipt(req,res,next){try{const payment=await paymentService.get(parseInt(req.params.id),req.session.user);const isStaff=(req.session.user.roles||[]).some(r=>['administrator','librarian'].includes(r));if(!isStaff&&Number(payment.user_id)!==Number(req.session.user.user_id))return res.status(403).json({success:false,message:'You can only view your own payment receipt'});if(payment.status!=='verified'||!payment.receipt_number)return res.status(409).json({success:false,message:'Receipt is available after payment verification'});res.type('application/pdf').attachment(`${payment.receipt_number}.pdf`);const pdf=new PDFDocument({margin:48});pdf.pipe(res);pdf.fillColor('#147d55').fontSize(20).text('Library payment receipt');pdf.moveDown();pdf.fillColor('#26382f').fontSize(11).text(`Receipt: ${payment.receipt_number}`);pdf.text(`Payment: ${payment.payment_number}`);pdf.text(`Date: ${new Date(payment.payment_date).toLocaleString()}`);pdf.text(`Amount: ${payment.currency} ${Number(payment.amount).toFixed(2)}`);pdf.text(`Status: ${payment.status}`);pdf.text(`Reference: ${payment.transaction_reference||'—'}`);pdf.end()}catch(error){next(error)}},
  async create(req, res, next) {
    try {
      const privileged = (req.session.user.roles || []).some((role) => ['administrator','librarian'].includes(role));
      const payment = await paymentService.create({ ...req.body, user_id: privileged ? (req.body.user_id || req.session.user.user_id) : req.session.user.user_id }, req.session.user);
      res.status(201).json({ success: true, message: 'Payment recorded', payment });
    } catch (err) { next(err); }
  },
  async verify(req, res, next) {
    try {
      const payment = await paymentService.verify(parseInt(req.params.id), req.session.user);
      res.json({ success: true, message: 'Payment verified', payment });
    } catch (err) { next(err); }
  },
  async reject(req, res, next) {
    try {
      const payment = await paymentService.reject(parseInt(req.params.id), req.session.user);
      res.json({ success: true, message: 'Payment rejected', payment });
    } catch (err) { next(err); }
  },
  async dailyReport(req, res, next) {
    try {
      const report = await paymentService.dailyReport(req.query.date || new Date().toISOString().split('T')[0], req.session.user);
      res.json({ success: true, report });
    } catch (err) { next(err); }
  }
};

module.exports = PaymentController;
