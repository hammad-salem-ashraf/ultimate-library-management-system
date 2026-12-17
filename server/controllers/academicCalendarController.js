const service=require('../services/academicCalendarService');
exports.list=async(req,res,next)=>{try{res.json({success:true,academicYears:await service.list()})}catch(e){next(e)}};
exports.create=async(req,res,next)=>{try{res.status(201).json({success:true,academic_year_id:await service.create(req.body,req.session.user)})}catch(e){next(e)}};
exports.update=async(req,res,next)=>{try{await service.update(Number(req.params.id),req.body,req.session.user);res.json({success:true})}catch(e){next(e)}};
exports.remove=async(req,res,next)=>{try{await service.remove(Number(req.params.id),req.session.user);res.json({success:true})}catch(e){next(e)}};
