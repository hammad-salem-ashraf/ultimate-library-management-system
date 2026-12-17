const router = require('express').Router();
const { param, body, query } = require('express-validator');
const reservationController = require('../controllers/reservationController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

router.use(requireAuth);

router.get('/',
  query('page').optional().isInt(), query('limit').optional().isInt(),
  reservationController.list);
router.get('/:id', param('id').isInt(), reservationController.get);
router.get('/:bookId/queue', requirePermission('reservations:review'), param('bookId').isInt(), reservationController.queue);
router.post('/',
  body('book_id').isInt().withMessage('Book required'),
  reservationController.create);
router.patch('/:id/status', requirePermission('reservations:review'), param('id').isInt(), body('status').isIn(['approved','rejected','expired']), reservationController.updateStatus);
router.post('/:id/checkout',param('id').isInt(),reservationController.checkout);
router.delete('/:id', param('id').isInt(), reservationController.remove);

module.exports = router;
