const fineService = require('../services/fineService');
const canManage = (user) => (user.roles || []).some((role) => ['administrator','librarian'].includes(role));

const FineController = {
  async list(req, res, next) {
    try {
      const result = await fineService.list({
        page: req.query.page, limit: req.query.limit, status: req.query.status || '',
        user_id: canManage(req.session.user) ? (req.query.user_id || '') : req.session.user.user_id, fine_type: req.query.fine_type || ''
      }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async get(req, res, next) {
    try {
      const fine = await fineService.get(parseInt(req.params.id), req.session.user);
      if (!canManage(req.session.user) && fine.user_id !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only view your own fines' });
      res.json({ success: true, fine });
    } catch (err) { next(err); }
  },
  async getByUser(req, res, next) {
    try {
      const userId = parseInt(req.params.userId);
      if (!canManage(req.session.user) && userId !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only view your own fines' });
      const fines = await fineService.getByUser(userId, req.query.status || '');
      res.json({ success: true, fines });
    } catch (err) { next(err); }
  },
  async create(req, res, next) {
    try {
      const fine = await fineService.create(req.body, req.session.user);
      res.status(201).json({ success: true, message: 'Fine generated', fine });
    } catch (err) { next(err); }
  },
  async markPaid(req, res, next) {
    try {
      res.status(410).json({ success: false, message: 'Fines are settled only by verified payment records' });
    } catch (err) { next(err); }
  },
  async waive(req, res, next) {
    try {
      const fine = await fineService.waive(parseInt(req.params.id), parseFloat(req.body.amount), req.body.reason, req.session.user.user_id, req.session.user.user_id, req.session.user);
      res.json({ success: true, message: 'Fine waived', fine });
    } catch (err) { next(err); }
  },
  async outstandingByUser(req, res, next) {
    try {
      const userId = parseInt(req.params.userId);
      if (!canManage(req.session.user) && userId !== req.session.user.user_id) return res.status(403).json({ success: false, message: 'You can only view your own fine balance' });
      const total = await fineService.outstandingByUser(userId);
      res.json({ success: true, outstanding: total });
    } catch (err) { next(err); }
  }
};

module.exports = FineController;
