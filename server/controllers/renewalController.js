const renewalService = require('../services/renewalService');

const RenewalController = {
  async list(req, res, next) {
    try {
      const result = await renewalService.list({ page: req.query.page, limit: req.query.limit }, req.session.user);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  },
  async create(req, res, next) {
    try {
      const renewal = await renewalService.create(req.body, req.session.user);
      res.json({ success: true, message: 'Book renewed', renewal });
    } catch (err) { next(err); }
  }
};

module.exports = RenewalController;
