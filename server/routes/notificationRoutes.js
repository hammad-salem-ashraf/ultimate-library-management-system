const router = require('express').Router();
const { param } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const controller = require('../controllers/notificationController');

router.use(requireAuth);
router.get('/', controller.list);
router.patch('/read-all', controller.readAll);
router.patch('/:id/read', param('id').isInt(), controller.read);
module.exports = router;
