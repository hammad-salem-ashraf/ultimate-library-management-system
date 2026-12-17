const { AuditLog, User } = require('../models/sequelize');

const Audit = {
  async log(userId, action, entityType, entityId, oldValues, newValues, meta = {}) {
    try {
      await AuditLog.create({
        user_id: userId || null,
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        old_values: oldValues || null,
        new_values: newValues || null,
        ip_address: meta.ipAddress || null,
        user_agent: meta.userAgent || null
      });
    } catch (err) {
      console.error('[Audit log error]', err.message);
    }
  },

  async findAll({ page = 1, limit = 50, action = '', entityType = '', userId = '' } = {}) {
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const offset = (safePage - 1) * safeLimit;
    const where = {};
    if (action) where.action = action;
    if (entityType) where.entity_type = entityType;
    if (userId) where.user_id = userId;

    const rows = await AuditLog.findAll({
      where,
      include: [{
        model: User,
        attributes: ['username', 'first_name', 'last_name'],
        required: false
      }],
      order: [['created_at', 'DESC']],
      limit: safeLimit,
      offset
    });

    const auditLogs = rows.map((row) => {
      const plain = row.get({ plain: true });
      const u = plain.User || {};
      delete plain.User;
      return {
        ...plain,
        username: u.username || null,
        first_name: u.first_name || null,
        last_name: u.last_name || null
      };
    });
    return { auditLogs };
  }
};

module.exports = Audit;
