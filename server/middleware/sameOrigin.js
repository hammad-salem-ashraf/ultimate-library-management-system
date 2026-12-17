const config=require('../config/config');
const safeMethods=new Set(['GET','HEAD','OPTIONS']);
module.exports=(req,res,next)=>{
  if(safeMethods.has(req.method)||!req.get('Origin'))return next();
  try{
    const incoming=new URL(req.get('Origin')).origin;
    const expected=new URL(config.appUrl).origin;
    if(incoming!==expected)return res.status(403).json({success:false,message:'Cross-origin state changes are not allowed'});
    next();
  }catch{return res.status(403).json({success:false,message:'Invalid request origin'})}
};
