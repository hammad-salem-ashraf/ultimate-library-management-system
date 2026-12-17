const router = require('express').Router();
const { param, body, query } = require('express-validator');
const borrowingController = require('../controllers/borrowingController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/',
  requirePermission('borrowings:view'),
  query('page').optional().isInt(), query('limit').optional().isInt(),
  borrowingController.list);
router.get('/:id/receipt.pdf',requirePermission('borrowings:view'),param('id').isInt(),borrowingController.receipt);
router.get('/:id', requirePermission('borrowings:view'), param('id').isInt(), borrowingController.get);
router.post('/',
  requirePermission('borrowings:create'),
  body('user_id').isInt().withMessage('User required'),
  body('items').isArray({ min: 1 }).withMessage('At least one item required'),
  borrowingController.create);
router.patch('/:id/status', requirePermission('borrowings:create'), param('id').isInt(), body('status').notEmpty(), borrowingController.updateStatus);

module.exports = router;
