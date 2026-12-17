const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const LibraryAsset = sequelize.define('LibraryAsset', {
    asset_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    asset_code: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    name: { type: DataTypes.STRING(150), allowNull: false },
    category: {
      type: DataTypes.ENUM('computer', 'desk', 'chair', 'printer', 'scanner', 'projector', 'other'),
      allowNull: false
    },
    description: { type: DataTypes.TEXT },
    location: { type: DataTypes.STRING(100) },
    room: { type: DataTypes.STRING(50) },
    condition: { type: DataTypes.ENUM('new', 'good', 'fair', 'damaged', 'retired'), allowNull: false, defaultValue: 'good' },
    status: { type: DataTypes.ENUM('available', 'in_use', 'maintenance', 'damaged', 'retired'), allowNull: false, defaultValue: 'available' },
    purchase_date: { type: DataTypes.DATEONLY },
    cost: { type: DataTypes.DECIMAL(12, 2) },
    serial_number: { type: DataTypes.STRING(100), unique: true },
    warranty_expiry: { type: DataTypes.DATEONLY },
    assigned_to: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'library_assets',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const AssetMaintenance = sequelize.define('AssetMaintenance', {
    maintenance_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    asset_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    maintenance_type: { type: DataTypes.ENUM('routine', 'repair', 'inspection'), allowNull: false },
    maintenance_date: { type: DataTypes.DATEONLY, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    cost: { type: DataTypes.DECIMAL(12, 2) },
    performed_by: { type: DataTypes.STRING(100) },
    next_maintenance_date: { type: DataTypes.DATEONLY },
    status: { type: DataTypes.ENUM('scheduled', 'completed', 'overdue'), allowNull: false, defaultValue: 'scheduled' }
  }, {
    tableName: 'asset_maintenance',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const ReadingRoom = sequelize.define('ReadingRoom', {
    room_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    capacity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'reading_rooms',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const StudySeat = sequelize.define('StudySeat', {
    seat_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    room_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_code: { type: DataTypes.STRING(20), allowNull: false },
    status: { type: DataTypes.ENUM('available', 'occupied', 'reserved', 'maintenance'), allowNull: false, defaultValue: 'available' }
  }, {
    tableName: 'study_seats',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const RoomReservation = sequelize.define('RoomReservation', {
    room_reservation_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    reservation_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    room_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    seat_id: { type: DataTypes.INTEGER.UNSIGNED },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    start_time: { type: DataTypes.DATE, allowNull: false },
    end_time: { type: DataTypes.DATE, allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'approved', 'active', 'completed', 'cancelled'), allowNull: false, defaultValue: 'pending' }
  }, {
    tableName: 'room_reservations',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const VisitorLog = sequelize.define('VisitorLog', {
    visitor_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED },
    visitor_name: { type: DataTypes.STRING(100) },
    visitor_type: { type: DataTypes.ENUM('student', 'staff', 'visitor', 'alumni'), allowNull: false },
    check_in: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    check_out: { type: DataTypes.DATE },
    purpose: { type: DataTypes.STRING(100) },
    qr_code_used: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, {
    tableName: 'visitor_logs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  return { LibraryAsset, AssetMaintenance, ReadingRoom, StudySeat, RoomReservation, VisitorLog };
};
