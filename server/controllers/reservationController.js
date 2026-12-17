const reservationService = require('../services/reservationService');
const isStaff = (user) => (user.roles || []).some((role) => ['administrator','librarian'].includes(role));

const ReservationController = {
  async list(req, res, next) {
    try {
      const result = await reservationService.list({
        page: req.query.page, limit: req.query.limit, status: req.query.status || '',
        user_id: isStaff(req.session.user) ? (req.query.user_id || '') : req.session.user.user_id, book_id: req.query.book_id || ''
      }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const reservation = await reservationService.get(parseInt(req.params.id), req.session.user);
      if (!isStaff(req.session.user) && reservation.user_id !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only view your own reservations' });
      res.json({ success: true, reservation });
    } catch (err) { next(err); }
  },
  async queue(req, res, next) {
    try {
      const queue = await reservationService.getQueue(parseInt(req.params.bookId), req.session.user);
      res.json({ success: true, queue });
    } catch (err) { next(err); }
  },
  async create(req, res, next) {
    try {
      const reservation = await reservationService.create(req.body, req.session.user);
      res.status(201).json({ success: true, message: 'Reservation created', reservation });
    } catch (err) { next(err); }
  },
  async updateStatus(req, res, next) {
    try {
      const reservation = await reservationService.updateStatus(parseInt(req.params.id), req.body.status, {}, req.session.user);
      res.json({ success: true, message: `Reservation ${req.body.status}`, reservation });
    } catch (err) { next(err); }
  },
  async remove(req, res, next) {
    try {
      const reservation = await reservationService.get(parseInt(req.params.id), req.session.user);
      if (!isStaff(req.session.user) && reservation.user_id !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only cancel your own reservations' });
      if (reservation.status !== 'pending') return res.status(409).json({ success: false, message: 'Only pending reservations can be cancelled' });
      await reservationService.remove(parseInt(req.params.id), req.session.user);
      res.json({ success: true, message: 'Reservation cancelled' });
    } catch (err) { next(err); }
  }
  ,async checkout(req,res,next){try{const borrowing=await reservationService.checkout(Number(req.params.id),req.session.user);res.status(201).json({success:true,borrowing})}catch(e){next(e)}}
};

module.exports = ReservationController;
