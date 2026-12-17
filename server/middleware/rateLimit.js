const buckets=new Map();
function rateLimit({windowMs=15*60*1000,max=10,message='Too many requests. Try again later.'}={}){
  return (req,res,next)=>{
    const key=req.ip||req.socket.remoteAddress||'unknown';const now=Date.now();let bucket=buckets.get(key);
    if(!bucket||bucket.resetAt<=now){bucket={count:0,resetAt:now+windowMs};buckets.set(key,bucket)}
    bucket.count++;
    if(bucket.count>max)return res.status(429).json({success:false,message,retry_after_seconds:Math.ceil((bucket.resetAt-now)/1000)});
    res.once('finish',()=>{if(res.statusCode<400)buckets.delete(key)});
    next();
  };
}
module.exports=rateLimit;
