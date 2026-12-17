const router = require('express').Router();
const { param, body } = require('express-validator');
const returnController = require('../controllers/returnController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/',
  requirePermission('borrowings:view'),
  returnController.list);
router.get('/:id/receipt.pdf',requirePermission('borrowings:view'),param('id').isInt(),returnController.receipt);
router.get('/:id', requirePermission('borrowings:view'), param('id').isInt(), returnController.get);
router.post('/',
  requirePermission('returns:process'),
  body('borrowing_id').isInt().withMessage('Borrowing required'),
  body('return_item_id').isInt().withMessage('Item required'),
  body('condition').isIn(['new','good','fair','damaged']).withMessage('Condition required'),
  returnController.create);

module.exports = router;
