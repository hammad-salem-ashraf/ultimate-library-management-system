const { Op } = require('sequelize');
const { SystemSetting, User, Role } = require('../models/sequelize');

let cached = null;
let expires = 0;

function isAllowedDuringMaintenance(req) {
  const fullPath = req.originalUrl.split('?')[0];
  return (
    fullPath === '/api/health' ||
    fullPath === '/api/auth/login' ||
    fullPath === '/api/auth/logout' ||
    fullPath === '/login' ||
    fullPath === '/logout'
  );
}

module.exports = async function maintenanceMode(req, res, next) {
  if (isAllowedDuringMaintenance(req)) return next();

  try {
    const now = Date.now();
    if (!cached || expires <= now) {
      try {
        const rows = await SystemSetting.findAll({
          attributes: ['setting_key', 'setting_value'],
          where: { setting_key: { [Op.in]: ['maintenance_mode', 'maintenance_message'] } }
        });
        const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
        cached = {
          enabled: map.maintenance_mode === 'true' || map.maintenance_mode === '1',
          message: map.maintenance_message || 'The library system is temporarily undergoing maintenance.'
        };
        expires = now + 15000;
      } catch {
        // Do not crash static/public pages if DB is temporarily unavailable
        cached = { enabled: false, message: '' };
        expires = now + 5000;
      }
    }

    if (!cached.enabled) return next();

    const userId = req.session?.user?.user_id;
    if (userId) {
      const adminUser = await User.findOne({
        attributes: ['user_id'],
        where: { user_id: userId, status: 'active' },
        include: [{
          model: Role,
          attributes: ['role_id'],
          where: { name: 'administrator', is_active: true },
          through: { attributes: [] },
          required: true
        }]
      });
      if (adminUser) return next();
    }

    res.set('Retry-After', '300');
    if (req.originalUrl.startsWith('/api') || req.xhr) {
      return res.status(503).json({
        success: false,
        message: cached.message,
        maintenance: true
      });
    }
    return res.status(503).render('errors/maintenance', {
      title: 'Scheduled Maintenance',
      message: cached.message
    });
  } catch (error) {
    next(error);
  }
};
