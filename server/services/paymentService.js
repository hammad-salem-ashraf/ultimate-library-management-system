const Payment = require('../models/Payment');
const Audit = require('./auditService');
const notifications = require('./notificationService');

const PaymentService = {
  async list(filters, user) {
    return Payment.findAll(filters);
  },
  async get(id, user) {
    const payment = await Payment.findById(id);
    if (!payment) throw new Error('Payment not found');
    return payment;
  },
  async create(data, user) {
    const payment = await Payment.create(data);
    await Audit.log(user.user_id, 'PAYMENT_CREATE', 'payments', payment.payment_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return payment;
  },
  async verify(id, user) {
    const payment = await Payment.verify(id, user.user_id);
    await Audit.log(user.user_id, 'PAYMENT_VERIFY', 'payments', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    try { await notifications.create({userId:payment.user_id,title:'Payment verified',message:`Your payment ${payment.payment_number} was verified. Receipt: ${payment.receipt_number}.`,type:'success',relatedType:'payments',relatedId:id}); }
    catch(error) { console.error('[Notification error]',error.message); }
    return payment;
  },
  async reject(id, user) {
    const payment = await Payment.reject(id, user.user_id);
    await Audit.log(user.user_id, 'PAYMENT_REJECT', 'payments', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return payment;
  },
  async dailyReport(date, user) {
    return Payment.dailyReport(date);
  }
};

module.exports = PaymentService;
