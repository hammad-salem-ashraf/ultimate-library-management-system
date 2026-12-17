const service=require('../services/assetService');
exports.list=async(req,res,next)=>{try{res.json({success:true,assets:await service.list()})}catch(e){next(e)}};
exports.create=async(req,res,next)=>{try{res.status(201).json({success:true,asset_id:await service.create(req.body,req.session.user)})}catch(e){next(e)}};
exports.update=async(req,res,next)=>{try{await service.update(Number(req.params.id),req.body,req.session.user);res.json({success:true,message:'Asset updated'})}catch(e){next(e)}};
exports.maintenance=async(req,res,next)=>{try{res.status(201).json({success:true,maintenance_id:await service.maintenance(Number(req.params.id),req.body,req.session.user)})}catch(e){next(e)}};
exports.maintenanceList=async(req,res,next)=>{try{res.json({success:true,records:await service.maintenanceList(Number(req.params.id))})}catch(e){next(e)}};
