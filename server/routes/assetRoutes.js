const router=require('express').Router();const {param,body}=require('express-validator');const {requireAuth}=require('../middleware/auth');const {requirePermission}=require('../middleware/rbac');const c=require('../controllers/assetController');
router.use(requireAuth,requirePermission('assets:manage'));
router.get('/',c.list);
router.post('/',body('asset_code').notEmpty(),body('name').notEmpty(),body('category').isIn(['computer','desk','chair','printer','scanner','projector','other']),c.create);
router.put('/:id',param('id').isInt(),c.update);
router.get('/:id/maintenance',param('id').isInt(),c.maintenanceList);
router.post('/:id/maintenance',param('id').isInt(),body('maintenance_type').isIn(['routine','repair','inspection']),body('description').notEmpty(),body('maintenance_date').isISO8601(),c.maintenance);
module.exports=router;
