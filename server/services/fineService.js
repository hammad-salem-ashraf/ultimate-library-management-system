const Fine = require('../models/Fine');
const Audit = require('./auditService');

const FineService = {
  async list(filters, user) {
    return Fine.findAll(filters);
  },
  async get(id, user) {
    const fine = await Fine.findById(id);
    if (!fine) throw new Error('Fine not found');
    return fine;
  },
  async getByUser(userId, status) {
    return Fine.findByUser(userId, status);
  },
  async create(data, user) {
    const fine = await Fine.create(data);
    await Audit.log(user.user_id, 'FINE_CREATE', 'fines', fine.fine_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return fine;
  },
  async markPaid(id, paidAmount, user) {
    const fine = await Fine.markPaid(id, paidAmount, user.user_id);
    await Audit.log(user.user_id, 'FINE_PAID', 'fines', id, null, { paid_amount: paidAmount }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return fine;
  },
  async waive(id, waivedAmount, reason, waivedBy, approvedBy, user) {
    const fine = await Fine.waive(id, waivedAmount, reason, waivedBy, approvedBy);
    await Audit.log(user.user_id, 'FINE_WAIVE', 'fines', id, null, { waived_amount: waivedAmount, reason }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return fine;
  },
  async outstandingByUser(userId) {
    return Fine.outstandingByUser(userId);
  }
};

module.exports = FineService;
