/**
 * Authentication middleware
 * Ensures a user is logged in (session-based) and handles both API and EJS web routes
 */

const User = require('../models/User');

function isApiRequest(req) {
  return req.originalUrl.startsWith('/api') || req.xhr;
}

function unauthenticated(req, res, message = 'Authentication required') {
  if (isApiRequest(req)) {
    return res.status(401).json({ success: false, message });
  }
  if (typeof req.flash === 'function') {
    req.flash('error', message);
  }
  return res.redirect('/login');
}

async function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return unauthenticated(req, res);
  }
  try {
    const current = await User.findById(req.session.user.user_id);
    if (!current || current.status !== 'active') {
      return req.session.destroy(() => unauthenticated(req, res, 'Account is no longer active'));
    }
    const roles = (current.roles || '').split(',').filter(Boolean);
    req.session.user = {
      ...req.session.user,
      first_name: current.first_name,
      last_name: current.last_name,
      email: current.email,
      status: current.status,
      roles,
      role_name: roles[0] || ''
    };
    res.locals.user = req.session.user;
    res.locals.isAuthenticated = true;
    res.locals.primaryRole = req.session.user.role_name || 'student';
    next();
  } catch (error) {
    next(error);
  }
}

function requireGuest(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect('/dashboard');
  }
  next();
}

function optionalAuth(req, res, next) {
  next();
}

module.exports = { requireAuth, requireGuest, optionalAuth };
