const config = require('../config/config');
const { SystemSetting } = require('../models/sequelize');

let settingsCache = {
  libraryName: 'Ultimate Enterprise Library',
  expires: 0
};

async function getLibraryName() {
  const now = Date.now();
  if (settingsCache.expires > now) {
    return settingsCache.libraryName;
  }
  try {
    const row = await SystemSetting.findOne({
      attributes: ['setting_value'],
      where: { setting_key: 'library_name' }
    });
    settingsCache = {
      libraryName: row?.setting_value || 'Ultimate Enterprise Library',
      expires: now + 30000
    };
  } catch {
    settingsCache.expires = now + 5000;
  }
  return settingsCache.libraryName;
}

module.exports = async function viewLocals(req, res, next) {
  const user = req.session?.user || null;
  const roles = Array.isArray(user?.roles) ? user.roles : [];

  res.locals.user = user;
  res.locals.isAuthenticated = Boolean(user);
  res.locals.config = config;
  res.locals.currentPath = req.path;
  res.locals.libraryName = await getLibraryName();
  res.locals.messages = {
    success: req.flash('success'),
    error: req.flash('error'),
    info: req.flash('info')
  };
  res.locals.hasRole = (...targetRoles) => targetRoles.some((r) => roles.includes(r));
  res.locals.primaryRole = user?.role_name || roles[0] || 'student';

  next();
};
