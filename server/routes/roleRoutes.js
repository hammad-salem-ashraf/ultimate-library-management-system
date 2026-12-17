const router=require('express').Router();const {param,body}=require('express-validator');const {requireAuth}=require('../middleware/auth');const {requirePermission}=require('../middleware/rbac');const c=require('../controllers/roleController');
router.use(requireAuth,requirePermission('users:manage_roles'));
router.get('/',c.list);router.get('/permissions',c.permissions);router.get('/:id/permissions',param('id').isInt(),c.getRolePermissions);router.put('/:id/permissions',param('id').isInt(),body('permission_ids').isArray(),c.setRolePermissions);
module.exports=router;
