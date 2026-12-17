const router = require('express').Router();
const { param, body, query } = require('express-validator');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const importFile=require('../middleware/dataImport');

router.use(requireAuth);

router.get('/roles',requirePermission('users:manage_roles'),userController.roles);
router.post('/import',requirePermission('users:create'),importFile,userController.importUsers);
router.get('/:id/history',requirePermission('users:view'),param('id').isInt(),userController.history);

router.get('/',
  requirePermission('users:view'),
  query('page').optional().isInt(), query('limit').optional().isInt(),
  userController.list);
router.get('/:id', requirePermission('users:view'), param('id').isInt(), userController.get);
router.post('/',
  requirePermission('users:create'),
  body('username').notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 8 }),
  userController.create);
router.put('/:id', requirePermission('users:edit'), param('id').isInt(), userController.update);
router.delete('/:id', requirePermission('users:delete'), param('id').isInt(), userController.remove);
router.patch('/:id/archive', requirePermission('users:delete'), param('id').isInt(), userController.archive);
router.patch('/:id/activate', requirePermission('users:edit'), param('id').isInt(), userController.activate);
router.patch('/:id/deactivate', requirePermission('users:edit'), param('id').isInt(), userController.deactivate);
router.patch('/:id/suspend', requirePermission('users:edit'), param('id').isInt(), userController.suspend);
router.patch('/:id/reactivate', requirePermission('users:edit'), param('id').isInt(), userController.reactivate);
router.post('/:id/role', requirePermission('users:manage_roles'), param('id').isInt(), body('role_id').isInt(), userController.assignRole);
router.delete('/:id/role/:roleId',requirePermission('users:manage_roles'),param('id').isInt(),param('roleId').isInt(),userController.removeRole);
router.post('/:id/reset-password',requirePermission('users:edit'),param('id').isInt(),userController.resetPassword);

module.exports = router;
