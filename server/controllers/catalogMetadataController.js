const service=require('../services/catalogMetadataService');
exports.list=async(req,res,next)=>{try{res.json({success:true,records:await service.list(req.params.kind)})}catch(error){next(error)}};
exports.create=async(req,res,next)=>{try{res.status(201).json({success:true,record:await service.create(req.params.kind,req.body,req.session.user)})}catch(error){next(error)}};
exports.update=async(req,res,next)=>{try{res.json({success:true,record:await service.update(req.params.kind,Number(req.params.id),req.body,req.session.user)})}catch(error){next(error)}};
exports.archive=async(req,res,next)=>{try{res.json({success:true,...await service.archive(req.params.kind,Number(req.params.id),req.session.user)})}catch(error){next(error)}};
