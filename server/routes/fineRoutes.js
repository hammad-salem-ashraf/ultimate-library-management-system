const router = require('express').Router();
const { param, body, query } = require('express-validator');
const fineController = require('../controllers/fineController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/',
  requirePermission('fines:view'),
  query('page').optional().isInt(), query('limit').optional().isInt(),
  fineController.list);
router.get('/:id', requirePermission('fines:view'), param('id').isInt(), fineController.get);
router.get('/user/:userId', requirePermission('fines:view'), param('userId').isInt(), fineController.getByUser);
router.get('/user/:userId/outstanding', requirePermission('fines:view'), param('userId').isInt(), fineController.outstandingByUser);
router.post('/',
  requirePermission('fines:create'),
  body('user_id').isInt().withMessage('User required'),
  body('fine_type').isIn(['overdue','damaged','lost','other']).withMessage('Fine type required'),
  body('amount').isNumeric().withMessage('Amount required'),
  fineController.create);
router.patch('/:id/pay', param('id').isInt(), fineController.markPaid);
router.patch('/:id/waive', requirePermission('fines:waive'), param('id').isInt(), body('amount').isNumeric(), body('reason').notEmpty(), fineController.waive);

module.exports = router;
