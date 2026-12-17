const { Notification } = require('../models/sequelize');

const NotificationService = {
  async list(userId, { page = 1, limit = 20, unread = false } = {}) {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const where = { user_id: userId };
    if (unread) where.is_read = false;

    const { count, rows } = await Notification.findAndCountAll({
      attributes: [
        'notification_id', 'title', 'message', 'type', 'channel',
        'is_read', 'sent_at', 'related_record_type', 'related_record_id'
      ],
      where,
      order: [['sent_at', 'DESC']],
      limit: safeLimit,
      offset: (safePage - 1) * safeLimit
    });

    return {
      notifications: rows.map((r) => r.get({ plain: true })),
      pagination: { page: safePage, limit: safeLimit, total: count }
    };
  },

  async markRead(userId, notificationId) {
    const [affected] = await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { notification_id: notificationId, user_id: userId } }
    );
    return affected > 0;
  },

  async markAllRead(userId) {
    const [affected] = await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { user_id: userId, is_read: false } }
    );
    return affected;
  },

  async create({ userId, title, message, type = 'info', relatedType = null, relatedId = null }) {
    const created = await Notification.create({
      user_id: userId,
      title,
      message,
      type,
      related_record_type: relatedType,
      related_record_id: relatedId
    });
    return created.notification_id;
  }
};

module.exports = NotificationService;
