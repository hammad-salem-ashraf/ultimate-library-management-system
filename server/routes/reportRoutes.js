const router = require('express').Router();
const { param, query } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const controller = require('../controllers/reportController');

router.get('/me/statement.pdf',requireAuth,controller.myStatement);
router.get('/:name.:format', requireAuth, requirePermission('reports:view'),
  param('name').isIn(['inventory','books','borrowings','fines','payments','users']),
  param('format').isIn(['pdf','xlsx']),
  query('from').optional().isISO8601(), query('to').optional().isISO8601(), controller.export);
module.exports = router;
