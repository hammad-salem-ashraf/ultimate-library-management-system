const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');
const Role = require('../models/Role');
const config = require('../config/config');
const { sendEmail } = require('../utils/email');
const Audit = require('./auditService');
const hashToken=token=>crypto.createHash('sha256').update(token).digest('hex');

const AuthService = {
  async register(userData, ipAddress, userAgent) {
    const { username, email, password, first_name, last_name, phone } = userData;

    const existing = await User.findByUsername(username);
    if (existing) throw new Error('Username already exists');

    const existingEmail = await User.findByEmail(email);
    if (existingEmail) throw new Error('Email already exists');

    const saltRounds = config.bcryptSaltRounds;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = await User.create({
      username, email, password_hash: passwordHash, first_name, last_name, phone
    });

    // Public registration cannot choose privileged roles. Administrators can
    // grant staff/librarian roles through the protected user management API.
    const roleName = 'student';
    const roleRecord = await Role.findByName(roleName);
    if (roleRecord) {
      await User.assignRole(user.user_id, roleRecord.role_id, null);
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    await User.setVerificationToken(user.user_id, hashToken(verificationToken));

    await sendEmail({
      to: email,
      subject: 'Verify your Ultimate Library account',
      text: `Hello ${first_name}, please verify your account: ${config.appUrl}/verify-email?token=${verificationToken}`,
      html: `<p>Hello ${first_name},</p><p>Please verify your account by <a href="${config.appUrl}/verify-email?token=${verificationToken}">clicking here</a>.</p>`
    });

    const auditData={username,email,first_name,last_name,phone};
    await Audit.log(null, 'USER_REGISTER', 'users', user.user_id, null, auditData, { ipAddress, userAgent });

    return { user: await User.findById(user.user_id), verificationToken };
  },

  async login(credentials, ipAddress, userAgent) {
    const { username, password } = credentials;

    const user = await User.findByUsername(username);
    if (!user) {
      await Audit.log(null, 'LOGIN_FAILED', 'users', null, null, { username }, { ipAddress, userAgent, reason: 'user_not_found' });
      throw new Error('Invalid username or password');
    }

    if (user.status === 'archived') throw new Error('Account is archived. Contact administrator.');
    if (user.status === 'suspended') throw new Error('Account is suspended. Contact administrator.');
    if (user.status === 'deactivated') throw new Error('Account is deactivated. Contact administrator.');
    if (user.status !== 'active') throw new Error('Account is not active. Verify your email or contact an administrator.');

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      throw new Error('Account is temporarily locked due to multiple failed login attempts.');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      await User.incrementFailedLogin(user.user_id);
      const attempts = user.failed_login_attempts + 1;
      if (attempts >= 5) {
        const lockUntil = new Date(Date.now() + 30 * 60 * 1000);
        await User.lockAccount(user.user_id, lockUntil);
      }
      await Audit.log(user.user_id, 'LOGIN_FAILED', 'users', user.user_id, null, { username }, { ipAddress, userAgent, reason: 'invalid_password' });
      throw new Error('Invalid username or password');
    }

    await User.resetFailedLogin(user.user_id);
    await User.updateLastLogin(user.user_id);

    const sessionUser = {
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role_name: user.roles ? user.roles.split(',')[0] : '',
      roles: user.roles ? user.roles.split(',') : [],
      status: user.status
    };

    await Audit.log(user.user_id, 'LOGIN_SUCCESS', 'users', user.user_id, null, null, { ipAddress, userAgent });

    return { user: sessionUser };
  },
  async logout(userId, ipAddress, userAgent) {
    await Audit.log(userId, 'LOGOUT', 'users', userId, null, null, { ipAddress, userAgent });
    return { success: true };
  },

  async verifyEmail(token) {
    const user = await User.verifyEmail(hashToken(token));
    if (!user) throw new Error('Invalid or expired verification token');
    return { user };
  },

  async forgotPassword(email) {
    const user = await User.findByEmail(email);
    if (!user) return { success: true, message: 'If the email exists, a reset link has been sent.' };

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await User.setResetToken(user.user_id, hashToken(resetToken), expires);

    await sendEmail({
      to: email,
      subject: 'Password Reset - Ultimate Library',
      text: `Hello ${user.first_name}, reset your password: ${config.appUrl}/reset-password?token=${resetToken}`,
      html: `<p>Hello ${user.first_name},</p><p>Click <a href="${config.appUrl}/reset-password?token=${resetToken}">here</a> to reset your password.</p>`
    });

    return { success: true, message: 'If the email exists, a reset link has been sent.' };
  },

  async resetPassword(token, newPassword) {
    const user = await User.findByResetToken(hashToken(token));
    if (!user) throw new Error('Invalid or expired reset token');

    const saltRounds = config.bcryptSaltRounds;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    await User.updatePassword(user.user_id, passwordHash);

    return { success: true, message: 'Password has been reset.' };
  },

  async changePassword(userId, oldPassword, newPassword) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const isMatch = await bcrypt.compare(oldPassword, user.password_hash);
    if (!isMatch) throw new Error('Current password is incorrect');

    const saltRounds = config.bcryptSaltRounds;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);
    await User.updatePassword(userId, passwordHash);

    return { success: true, message: 'Password changed successfully.' };
  },

  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');
    const { password_hash, email_verification_token, password_reset_token, password_reset_expires, failed_login_attempts, locked_until, ...profile } = user;
    const permissions = await User.getUserPermissions(userId);
    return { ...profile, permissions };
  },

  async updateProfile(userId, data) {
    const allowed={};
    for(const key of ['first_name','last_name','phone'])if(data[key]!==undefined)allowed[key]=String(data[key]).trim()||null;
    if(!Object.keys(allowed).length)throw Object.assign(new Error('No profile fields supplied'),{status:400});
    if((allowed.first_name!==undefined&&!allowed.first_name)||(allowed.last_name!==undefined&&!allowed.last_name))throw Object.assign(new Error('Name fields cannot be empty'),{status:400});
    const before=await User.findById(userId);
    if(!before)throw Object.assign(new Error('Account not found'),{status:404});
    const after=await User.update(userId,allowed);
    await Audit.log(userId,'PROFILE_UPDATE','users',userId,before,allowed);
    return after;
  },

  async issuePasswordReset(userId) {
    const user=await User.findById(userId);
    if(!user)throw Object.assign(new Error('User not found'),{status:404});
    const token=crypto.randomBytes(32).toString('hex');
    const expires=new Date(Date.now()+60*60*1000);
    await User.setResetToken(userId,hashToken(token),expires);
    await sendEmail({to:user.email,subject:'Password reset - Ultimate Library',text:`Reset your password: ${config.appUrl}/reset-password?token=${token}`,html:`<p><a href="${config.appUrl}/reset-password?token=${token}">Reset your password</a>. This link expires in one hour.</p>`});
    await Audit.log(userId,'ADMIN_PASSWORD_RESET_REQUEST','users',userId);
    return {success:true,message:'Password reset link sent'};
  }
};

module.exports = AuthService;


