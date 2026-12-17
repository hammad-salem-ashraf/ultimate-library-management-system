const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const auditService = require('../services/auditService');

router.use(requireAuth, requirePermission('audit:view'));

router.get('/', async (req, res, next) => {
  try {
    const result = await auditService.findAll({
      page: req.query.page,
      limit: req.query.limit,
      action: req.query.action || '',
      entityType: req.query.entity_type || '',
      userId: req.query.user_id || ''
    });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
