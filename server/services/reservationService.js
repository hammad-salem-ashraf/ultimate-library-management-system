const Reservation = require('../models/Reservation');
const Audit = require('./auditService');
const notifications=require('./notificationService');
const borrowingService=require('./borrowingService');

const ReservationService = {
  async list(filters, user) {
    return Reservation.findAll(filters);
  },
  async get(id, user) {
    const reservation = await Reservation.findById(id);
    if (!reservation) throw new Error('Reservation not found');
    return reservation;
  },
  async getQueue(bookId, user) {
    return Reservation.getQueue(bookId);
  },
  async create(data, user) {
    const reservation = await Reservation.create(data, user.user_id);
    await Audit.log(user.user_id, 'RESERVATION_CREATE', 'reservations', reservation.reservation_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return reservation;
  },
  async updateStatus(id, status, data, user) {
    const updates = status === 'approved' ? { approved_by: user.user_id, approved_at: new Date() } : {};
    const reservation = await Reservation.updateStatus(id, status, updates, user.user_id);
    await Audit.log(user.user_id, `RESERVATION_${status.toUpperCase()}`, 'reservations', id, null, { status }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    if(status==='approved')try{await notifications.create({userId:reservation.user_id,title:'Reserved book is ready',message:`Your reservation ${reservation.reservation_number} has been approved. Collect the assigned copy before ${new Date(reservation.expiration_date).toLocaleDateString()}.`,type:'success',relatedType:'reservations',relatedId:id})}catch{}
    if(status==='rejected')try{await notifications.create({userId:reservation.user_id,title:'Reservation update',message:`Your reservation ${reservation.reservation_number} was not approved.`,type:'warning',relatedType:'reservations',relatedId:id})}catch{}
    return reservation;
  },
  async remove(id, user) {
    const ok = await Reservation.remove(id);
    if (!ok) throw new Error('Reservation not found');
    await Audit.log(user.user_id, 'RESERVATION_DELETE', 'reservations', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return { success: true };
  }
  ,async checkout(id,user){
    const reservation=await Reservation.findById(id);
    if(!reservation||Number(reservation.user_id)!==Number(user.user_id))throw Object.assign(new Error('Reservation not found for this account'),{status:404});
    if(reservation.status!=='approved'||new Date(reservation.expiration_date)<=new Date())throw Object.assign(new Error('Reservation is not ready for checkout'),{status:409});
    const borrowing=await borrowingService.create({user_id:user.user_id,reservation_id:id,items:[{copy_id:reservation.copy_id}]},user);
    await Audit.log(user.user_id,'RESERVATION_CHECKOUT','reservations',id,null,{borrowing_id:borrowing.borrowing_id});
    return borrowing;
  }
};

module.exports = ReservationService;
