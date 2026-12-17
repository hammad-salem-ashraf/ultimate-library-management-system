const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const NotificationTemplate = sequelize.define('NotificationTemplate', {
    template_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    type: { type: DataTypes.ENUM('in_app', 'email', 'sms'), allowNull: false },
    subject: { type: DataTypes.STRING(255) },
    body: { type: DataTypes.TEXT, allowNull: false },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'notification_templates',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const Notification = sequelize.define('Notification', {
    notification_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    template_id: { type: DataTypes.INTEGER.UNSIGNED },
    title: { type: DataTypes.STRING(255), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    type: { type: DataTypes.ENUM('info', 'success', 'warning', 'error'), allowNull: false, defaultValue: 'info' },
    channel: { type: DataTypes.ENUM('in_app', 'email', 'sms'), allowNull: false, defaultValue: 'in_app' },
    is_read: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    read_at: { type: DataTypes.DATE },
    related_record_type: { type: DataTypes.STRING(50) },
    related_record_id: { type: DataTypes.INTEGER.UNSIGNED },
    sent_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    expires_at: { type: DataTypes.DATE }
  }, {
    tableName: 'notifications',
    timestamps: false
  });

  const Faq = sequelize.define('Faq', {
    faq_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    category: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'General' },
    question: { type: DataTypes.STRING(255), allowNull: false },
    answer: { type: DataTypes.TEXT, allowNull: false },
    sort_order: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED },
    updated_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'faqs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const Announcement = sequelize.define('Announcement', {
    announcement_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    target_roles: { type: DataTypes.JSON },
    priority: { type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'), allowNull: false, defaultValue: 'normal' },
    starts_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    expires_at: { type: DataTypes.DATE },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'announcements',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Feedback = sequelize.define('Feedback', {
    feedback_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED },
    subject: { type: DataTypes.STRING(255), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    rating: { type: DataTypes.TINYINT.UNSIGNED },
    category: { type: DataTypes.STRING(50) },
    status: { type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'), allowNull: false, defaultValue: 'open' },
    admin_response: { type: DataTypes.TEXT },
    responded_by: { type: DataTypes.INTEGER.UNSIGNED },
    responded_at: { type: DataTypes.DATE }
  }, {
    tableName: 'feedback',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Complaint = sequelize.define('Complaint', {
    complaint_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED },
    title: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.STRING(50) },
    priority: { type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'), allowNull: false, defaultValue: 'medium' },
    status: { type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'rejected', 'closed'), allowNull: false, defaultValue: 'open' },
    admin_response: { type: DataTypes.TEXT },
    resolved_by: { type: DataTypes.INTEGER.UNSIGNED },
    resolved_at: { type: DataTypes.DATE }
  }, {
    tableName: 'complaints',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return { NotificationTemplate, Notification, Faq, Announcement, Feedback, Complaint };
};
