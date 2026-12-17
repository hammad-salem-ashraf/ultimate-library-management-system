const router = require('express').Router();
const { param, body } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const controller = require('../controllers/settingsController');
router.use(requireAuth,requirePermission('settings:manage'));
router.get('/',controller.list);
router.put('/:key',param('key').matches(/^[a-z0-9_.-]{2,100}$/i),body('value').exists(),controller.update);
module.exports=router;
