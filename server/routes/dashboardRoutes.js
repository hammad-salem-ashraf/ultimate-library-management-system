const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const controller = require('../controllers/dashboardController');

router.get('/recommendations', requireAuth, controller.recommendations);
router.get('/', requireAuth, controller.get);
module.exports = router;
