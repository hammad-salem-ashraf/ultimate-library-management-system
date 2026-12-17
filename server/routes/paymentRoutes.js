const router = require('express').Router();
const { param, body, query } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/',
  requirePermission('payments:verify'),
  query('page').optional().isInt(), query('limit').optional().isInt(),
  paymentController.list);
router.get('/mine', requirePermission('payments:record'), paymentController.listMine);
router.get('/:id/receipt.pdf',requirePermission('payments:record'),param('id').isInt(),paymentController.receipt);
router.get('/:id', requirePermission('payments:verify'), param('id').isInt(), paymentController.get);
router.post('/',
  requirePermission('payments:record'),
  body('fine_id').isInt().withMessage('Fine required'),
  body('amount').isNumeric().withMessage('Amount required'),
  paymentController.create);
router.patch('/:id/verify', requirePermission('payments:verify'), param('id').isInt(), paymentController.verify);
router.patch('/:id/reject', requirePermission('payments:verify'), param('id').isInt(), paymentController.reject);
router.get('/reports/daily', requirePermission('payments:verify'), query('date').optional(), paymentController.dailyReport);

module.exports = router;
