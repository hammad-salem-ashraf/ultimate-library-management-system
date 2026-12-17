const service=require('../services/acquisitionService');
exports.list=async(req,res,next)=>{try{res.json({success:true,...await service.list(req.session.user,req.query)})}catch(e){next(e)}};
exports.create=async(req,res,next)=>{try{res.status(201).json({success:true,request:await service.create(req.body,req.session.user)})}catch(e){next(e)}};
exports.status=async(req,res,next)=>{try{res.json({success:true,request:await service.updateStatus(Number(req.params.id),req.body,req.session.user)})}catch(e){next(e)}};
exports.cancel=async(req,res,next)=>{try{await service.cancel(Number(req.params.id),req.session.user);res.json({success:true,message:'Request cancelled'})}catch(e){next(e)}};
