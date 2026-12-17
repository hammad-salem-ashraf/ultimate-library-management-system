const router = require('express').Router();
const { body } = require('express-validator');
const renewalController = require('../controllers/renewalController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/', requirePermission('borrowings:view'), renewalController.list);
router.post('/',
  requirePermission('renewals:request'),
  body('borrowing_item_id').isInt().withMessage('Item required'),
  renewalController.create);

module.exports = router;
