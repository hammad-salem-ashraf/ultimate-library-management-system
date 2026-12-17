const Return = require('../models/Return');
const Audit = require('./auditService');
const notifications=require('./notificationService');

const ReturnService = {
  async list(filters, user) {
    return Return.findAll(filters);
  },
  async get(id, user) {
    const ret = await Return.findById(id);
    if (!ret) throw new Error('Return not found');
    return ret;
  },
  async create(data, user) {
    const result = await Return.create(data, user.user_id);
    await Audit.log(user.user_id, 'RETURN_PROCESS', 'returns', result.retResult, null, { receipt_number: result.receipt_number, fine_amount: result.fineAmount }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    if(result.reservationUserId)try{await notifications.create({userId:result.reservationUserId,title:'Reserved book available',message:'A copy is ready for collection. Your reservation expires in seven days.',type:'success',relatedType:'reservations'})}catch{}
    return result;
  }
};

module.exports = ReturnService;
