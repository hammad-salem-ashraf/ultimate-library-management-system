const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ResourceCategory = sequelize.define('ResourceCategory', {
    resource_category_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'resource_categories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const DigitalResource = sequelize.define('DigitalResource', {
    resource_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    description: { type: DataTypes.TEXT },
    resource_category_id: { type: DataTypes.INTEGER.UNSIGNED },
    author: { type: DataTypes.STRING(255) },
    publisher: { type: DataTypes.STRING(150) },
    publication_year: { type: DataTypes.INTEGER },
    isbn: { type: DataTypes.STRING(30) },
    doi: { type: DataTypes.STRING(100) },
    file_path: { type: DataTypes.STRING(500), allowNull: false },
    file_type: { type: DataTypes.STRING(20), allowNull: false },
    file_size: { type: DataTypes.BIGINT.UNSIGNED },
    cover_path: { type: DataTypes.STRING(500) },
    access_level: {
      type: DataTypes.ENUM('public', 'registered', 'staff_only', 'restricted'),
      allowNull: false,
      defaultValue: 'registered'
    },
    download_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    view_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM('active', 'archived', 'replaced'), allowNull: false, defaultValue: 'active' },
    uploaded_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'digital_resources',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const ResourceAccessLog = sequelize.define('ResourceAccessLog', {
    log_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    resource_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    access_type: { type: DataTypes.ENUM('view', 'download'), allowNull: false },
    accessed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    ip_address: { type: DataTypes.STRING(45) }
  }, {
    tableName: 'resource_access_logs',
    timestamps: false
  });

  const Download = sequelize.define('Download', {
    download_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    resource_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    downloaded_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    ip_address: { type: DataTypes.STRING(45) }
  }, {
    tableName: 'downloads',
    timestamps: false
  });

  return { ResourceCategory, DigitalResource, ResourceAccessLog, Download };
};
