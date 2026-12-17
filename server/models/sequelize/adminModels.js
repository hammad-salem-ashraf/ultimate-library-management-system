const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AuditLog = sequelize.define('AuditLog', {
    audit_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entity_type: { type: DataTypes.STRING(50), allowNull: false },
    entity_id: { type: DataTypes.INTEGER.UNSIGNED },
    old_values: { type: DataTypes.JSON },
    new_values: { type: DataTypes.JSON },
    ip_address: { type: DataTypes.STRING(45) },
    user_agent: { type: DataTypes.TEXT }
  }, {
    tableName: 'audit_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const SystemSetting = sequelize.define('SystemSetting', {
    setting_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    setting_key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    setting_value: { type: DataTypes.TEXT },
    setting_type: {
      type: DataTypes.ENUM('string', 'integer', 'decimal', 'boolean', 'json'),
      allowNull: false,
      defaultValue: 'string'
    },
    category: { type: DataTypes.STRING(50), allowNull: false },
    description: { type: DataTypes.TEXT },
    is_public: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    updated_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'system_settings',
    timestamps: true,
    createdAt: false,
    updatedAt: 'updated_at'
  });

  const BackupLog = sequelize.define('BackupLog', {
    backup_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    backup_type: { type: DataTypes.ENUM('manual', 'scheduled'), allowNull: false },
    file_path: { type: DataTypes.STRING(500), allowNull: false },
    file_size: { type: DataTypes.BIGINT.UNSIGNED },
    status: { type: DataTypes.ENUM('success', 'failed', 'verifying'), allowNull: false, defaultValue: 'success' },
    started_at: { type: DataTypes.DATE, allowNull: false },
    completed_at: { type: DataTypes.DATE },
    created_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'backup_logs',
    timestamps: false
  });

  return { AuditLog, SystemSetting, BackupLog };
};
