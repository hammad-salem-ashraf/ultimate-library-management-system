const Renewal = require('../models/Renewal');
const Audit = require('./auditService');

const RenewalService = {
  async list(filters, user) {
    const staff=(user.roles||[]).some(r=>['administrator','librarian'].includes(r));
    return Renewal.findAll({...filters,user_id:staff?'':user.user_id});
  },
  async create(data, user) {
    const renewal = await Renewal.create(data, user);
    await Audit.log(user.user_id, 'RENEWAL_CREATE', 'renewals', renewal.renewal_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return renewal;
  }
};

module.exports = RenewalService;
