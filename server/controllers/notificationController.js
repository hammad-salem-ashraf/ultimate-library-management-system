const service = require('../services/notificationService');

exports.list = async (req, res, next) => {
  try { res.json({ success: true, ...await service.list(req.session.user.user_id, req.query) }); }
  catch (error) { next(error); }
};
exports.read = async (req, res, next) => {
  try {
    const updated = await service.markRead(req.session.user.user_id, Number(req.params.id));
    if (!updated) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true });
  } catch (error) { next(error); }
};
exports.readAll = async (req, res, next) => {
  try { res.json({ success: true, updated: await service.markAllRead(req.session.user.user_id) }); }
  catch (error) { next(error); }
};
