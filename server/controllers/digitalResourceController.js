const path=require('path');
const config=require('../config/config');
const service=require('../services/digitalResourceService');

exports.list=async(req,res,next)=>{try{res.json({success:true,...await service.list(req.session?.user||null,req.query)})}catch(e){next(e)}};
exports.categories=async(req,res,next)=>{try{res.json({success:true,categories:await service.categories()})}catch(e){next(e)}};
exports.upload=async(req,res,next)=>{try{const id=await service.upload(req.body,req.file,req.session.user);res.status(201).json({success:true,resource_id:id,message:'Resource uploaded'})}catch(e){if(req.file)require('fs').promises.unlink(req.file.path).catch(()=>{});next(e)}};
exports.download=async(req,res,next)=>{try{const resource=await service.getDownload(Number(req.params.id),req.session.user,req.ip);const filename=path.basename(resource.file_path);res.download(path.join(config.uploadDir,filename),`${resource.title}${path.extname(filename)}`)}catch(e){next(e)}};
exports.archive=async(req,res,next)=>{try{await service.archive(Number(req.params.id),req.session.user);res.json({success:true,message:'Resource archived'})}catch(e){next(e)}};
