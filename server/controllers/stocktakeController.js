const service=require('../services/stocktakeService');
exports.list=async(req,res,next)=>{try{res.json({success:true,sessions:await service.list(req.query.status||'')})}catch(e){next(e)}};
exports.start=async(req,res,next)=>{try{res.status(201).json({success:true,inventory_session_id:await service.start(req.body,req.session.user)})}catch(e){next(e)}};
exports.count=async(req,res,next)=>{try{res.json({success:true,copy:await service.count(Number(req.params.id),req.body.code,req.session.user)})}catch(e){next(e)}};
exports.report=async(req,res,next)=>{try{res.json({success:true,...await service.report(Number(req.params.id))})}catch(e){next(e)}};
exports.complete=async(req,res,next)=>{try{res.json({success:true,...await service.complete(Number(req.params.id),req.session.user)})}catch(e){next(e)}};
exports.adjust=async(req,res,next)=>{try{res.json({success:true,...await service.adjustLost(Number(req.params.id),req.body.copy_ids,req.session.user)})}catch(e){next(e)}};
