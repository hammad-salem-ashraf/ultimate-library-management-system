const service = require('../services/settingsService');
exports.list = async (req,res,next)=>{try{res.json({success:true,settings:await service.list()})}catch(e){next(e)}};
exports.update = async (req,res,next)=>{try{res.json({success:true,setting:await service.update(req.params.key,req.body.value,req.session.user)})}catch(e){next(e)}};
