/**
 * Role-Based Access Control (RBAC) middleware
 * Protects routes by role and/or permission for both API and EJS web routes
 */

const User = require('../models/User');

function isApiRequest(req) {
  return req.originalUrl.startsWith('/api') || req.xhr;
}

function denyAccess(req, res, status, message) {
  if (isApiRequest(req)) {
    return res.status(status).json({ success: false, message });
  }
  if (status === 401) {
    if (typeof req.flash === 'function') req.flash('error', message);
    return res.redirect('/login');
  }
  return res.status(status).render('errors/403', {
    title: 'Access Denied',
    message
  });
}

function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.session || !req.session.user) {
      return denyAccess(req, res, 401, 'Authentication required');
    }
    const userRoles = req.session.user.roles || [];
    const hasRole = allowedRoles.some((r) => userRoles.includes(r));
    if (!hasRole) {
      return denyAccess(req, res, 403, 'Insufficient role permissions');
    }
    next();
  };
}

function requirePermission(...permissions) {
  return async function (req, res, next) {
    if (!req.session || !req.session.user) {
      return denyAccess(req, res, 401, 'Authentication required');
    }
    try {
      const userPermissions = await User.getUserPermissions(req.session.user.user_id);
      const hasPermission = permissions.some((p) => userPermissions.includes(p));
      if (!hasPermission) {
        return denyAccess(req, res, 403, 'Insufficient permissions');
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

function requireRoleOrPermission(options = {}) {
  const { roles = [], permissions = [] } = options;
  return async function (req, res, next) {
    if (!req.session || !req.session.user) {
      return denyAccess(req, res, 401, 'Authentication required');
    }
    const userRoles = req.session.user.roles || [];
    const hasRole = roles.length === 0 || roles.some((r) => userRoles.includes(r));
    if (hasRole) return next();
    try {
      const userPermissions = await User.getUserPermissions(req.session.user.user_id);
      const hasPermission = permissions.length === 0 || permissions.some((p) => userPermissions.includes(p));
      if (!hasPermission) {
        return denyAccess(req, res, 403, 'Insufficient access rights');
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

function notSuspended(req, res, next) {
  if (!req.session || !req.session.user) {
    return denyAccess(req, res, 401, 'Authentication required');
  }
  if (req.session.user.status === 'suspended') {
    return denyAccess(req, res, 403, 'Account is suspended');
  }
  next();
}

module.exports = { requireRole, requirePermission, requireRoleOrPermission, notSuspended };
