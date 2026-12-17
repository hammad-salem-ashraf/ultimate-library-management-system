const authService = require('../services/authService');
const { validationResult } = require('express-validator');
const memberProfile=require('../services/memberProfileService');

const AuthController = {
  async register(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent') || '';
      const result = await authService.register(req.body, ipAddress, userAgent);
      res.status(201).json({
        success: true,
        message: 'Registration successful. Please verify your email.',
        user: {
          user_id: result.user.user_id,
          username: result.user.username,
          email: result.user.email,
          first_name: result.user.first_name,
          last_name: result.user.last_name,
          roles: result.user.roles ? result.user.roles.split(',') : []
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent') || '';
      const result = await authService.login(req.body, ipAddress, userAgent);
      req.session.regenerate((regenerateError) => {
        if (regenerateError) return next(regenerateError);
        req.session.user = result.user;
        req.session.save((saveError) => {
          if (saveError) return next(saveError);
          res.json({ success:true,message:'Login successful',user:result.user,redirect:'/dashboard' });
        });
      });
    } catch (err) {
      next(err);
    }
  },

  async logout(req, res, next) {
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent') || '';
      const userId = req.session.user ? req.session.user.user_id : null;
      await authService.logout(userId, ipAddress, userAgent);
      req.session.destroy(() => {
        res.clearCookie('uls_session');
        res.json({ success: true, message: 'Logged out successfully' });
      });
    } catch (err) {
      next(err);
    }
  },

  async verifyEmail(req, res, next) {
    try {
      const { token } = req.query;
      if (!token) return res.status(400).json({ success: false, message: 'Verification token is required' });
      const result = await authService.verifyEmail(token);
      res.json({ success: true, message: 'Email verified successfully', user: result.user });
    } catch (err) {
      next(err);
    }
  },

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
      const result = await authService.forgotPassword(email);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const { token, password } = req.body;
      if (!token || !password) return res.status(400).json({ success: false, message: 'Token and password are required' });
      if(String(password).length<8)return res.status(400).json({success:false,message:'Password must be at least eight characters'});
      const result = await authService.resetPassword(token, password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async changePassword(req, res, next) {
    try {
      const userId = req.session.user.user_id;
      const { old_password, new_password } = req.body;
      if (!old_password || !new_password) {
        return res.status(400).json({ success: false, message: 'Old and new passwords are required' });
      }
      const result = await authService.changePassword(userId, old_password, new_password);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getProfile(req, res, next) {
    try {
      const userId = req.session.user.user_id;
      const profile = await authService.getProfile(userId);
      res.json({ success: true, user: profile });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req,res,next) {
    try {
      const user=await authService.updateProfile(req.session.user.user_id,req.body);
      req.session.user={...req.session.user,first_name:user.first_name,last_name:user.last_name,email:user.email,username:user.username};
      const {password_hash,email_verification_token,password_reset_token,password_reset_expires,failed_login_attempts,locked_until,...safe}=user;
      res.json({success:true,message:'Profile updated',user:safe});
    } catch(err) { next(err); }
  },

  async me(req, res) {
    res.json({ success: true, user: req.session.user });
  }
  ,async getAcademicProfile(req,res,next){try{res.json({success:true,...await memberProfile.get(req.session.user)})}catch(e){next(e)}}
  ,async updateAcademicProfile(req,res,next){try{res.json({success:true,profile:await memberProfile.update(req.session.user,req.body)})}catch(e){next(e)}}
};

module.exports = AuthController;
