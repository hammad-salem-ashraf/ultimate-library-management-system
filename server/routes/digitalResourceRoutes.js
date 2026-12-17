const router=require('express').Router();
const {param,body}=require('express-validator');
const {requireAuth}=require('../middleware/auth');
const {requirePermission}=require('../middleware/rbac');
const upload=require('../middleware/digitalUpload');
const controller=require('../controllers/digitalResourceController');

router.get('/',requireAuth,requirePermission('digital:view'),controller.list);
router.get('/categories',requireAuth,requirePermission('digital:view'),controller.categories);
router.post('/',requireAuth,requirePermission('digital:manage'),upload,body('title').notEmpty(),body('access_level').optional().isIn(['public','registered','staff_only','restricted']),controller.upload);
router.get('/:id/download',requireAuth,requirePermission('digital:view'),param('id').isInt(),controller.download);
router.patch('/:id/archive',requireAuth,requirePermission('digital:manage'),param('id').isInt(),controller.archive);
module.exports=router;
