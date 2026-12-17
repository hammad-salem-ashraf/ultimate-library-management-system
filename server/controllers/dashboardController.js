const dashboardService = require('../services/dashboardService');

exports.get = async (req, res, next) => {
  try {
    res.json({ success: true, dashboard: await dashboardService.get(req.session.user) });
  } catch (error) { next(error); }
};

exports.recommendations = async (req,res,next)=>{try{res.json({success:true,books:await dashboardService.recommendations(req.session.user)})}catch(error){next(error)}};
