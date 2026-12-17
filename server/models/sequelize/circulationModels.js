const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Borrowing = sequelize.define('Borrowing', {
    borrowing_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    transaction_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    librarian_id: { type: DataTypes.INTEGER.UNSIGNED },
    borrow_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    due_date: { type: DataTypes.DATE, allowNull: false },
    return_date: { type: DataTypes.DATE },
    status: {
      type: DataTypes.ENUM('active', 'returned', 'overdue', 'lost', 'cancelled'),
      allowNull: false,
      defaultValue: 'active'
    },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'borrowings',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const BorrowingItem = sequelize.define('BorrowingItem', {
    borrowing_item_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    borrowing_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    copy_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    issue_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    due_date: { type: DataTypes.DATE, allowNull: false },
    return_date: { type: DataTypes.DATE },
    status: {
      type: DataTypes.ENUM('issued', 'returned', 'overdue', 'lost', 'damaged'),
      allowNull: false,
      defaultValue: 'issued'
    },
    condition_at_issue: {
      type: DataTypes.ENUM('new', 'good', 'fair', 'damaged'),
      allowNull: false,
      defaultValue: 'good'
    },
    condition_at_return: {
      type: DataTypes.ENUM('new', 'good', 'fair', 'damaged')
    }
  }, {
    tableName: 'borrowing_items',
    timestamps: false
  });

  const ReturnRecord = sequelize.define('ReturnRecord', {
    return_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    borrowing_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    return_item_id: { type: DataTypes.INTEGER.UNSIGNED },
    librarian_id: { type: DataTypes.INTEGER.UNSIGNED },
    return_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    condition: { type: DataTypes.ENUM('new', 'good', 'fair', 'damaged'), allowNull: false },
    missing_components: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    damage_notes: { type: DataTypes.TEXT },
    fine_applied: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0.00 },
    fine_id: { type: DataTypes.INTEGER.UNSIGNED },
    receipt_number: { type: DataTypes.STRING(30) }
  }, {
    tableName: 'returns',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Renewal = sequelize.define('Renewal', {
    renewal_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    borrowing_item_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    renewal_number: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    previous_due_date: { type: DataTypes.DATE, allowNull: false },
    new_due_date: { type: DataTypes.DATE, allowNull: false },
    renewal_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    processed_by: { type: DataTypes.INTEGER.UNSIGNED },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'renewals',
    timestamps: false
  });

  const Reservation = sequelize.define('Reservation', {
    reservation_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    reservation_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    copy_id: { type: DataTypes.INTEGER.UNSIGNED },
    queue_position: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    reservation_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    expiration_date: { type: DataTypes.DATE, allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'fulfilled', 'cancelled', 'rejected', 'expired'),
      allowNull: false,
      defaultValue: 'pending'
    },
    notification_sent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE },
    cancelled_at: { type: DataTypes.DATE },
    cancellation_reason: { type: DataTypes.TEXT },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'reservations',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  return { Borrowing, BorrowingItem, ReturnRecord, Renewal, Reservation };
};
