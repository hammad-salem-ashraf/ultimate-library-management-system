const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PaymentMethod = sequelize.define('PaymentMethod', {
    payment_method_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'payment_methods',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Fine = sequelize.define('Fine', {
    fine_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    borrowing_id: { type: DataTypes.INTEGER.UNSIGNED },
    return_id: { type: DataTypes.INTEGER.UNSIGNED },
    fine_type: { type: DataTypes.ENUM('overdue', 'damaged', 'lost', 'other'), allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    currency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'USD' },
    status: {
      type: DataTypes.ENUM('outstanding', 'paid', 'waived', 'partially_paid'),
      allowNull: false,
      defaultValue: 'outstanding'
    },
    paid_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0.00 },
    waived_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0.00 },
    generated_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    due_date: { type: DataTypes.DATE },
    paid_date: { type: DataTypes.DATE },
    waived_date: { type: DataTypes.DATE },
    waived_by: { type: DataTypes.INTEGER.UNSIGNED },
    waiver_reason: { type: DataTypes.TEXT },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'fines',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const Payment = sequelize.define('Payment', {
    payment_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    payment_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    fine_id: { type: DataTypes.INTEGER.UNSIGNED },
    payment_method_id: { type: DataTypes.INTEGER.UNSIGNED },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    currency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'USD' },
    status: {
      type: DataTypes.ENUM('pending', 'verified', 'rejected', 'refunded'),
      allowNull: false,
      defaultValue: 'pending'
    },
    payment_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    verified_by: { type: DataTypes.INTEGER.UNSIGNED },
    verified_at: { type: DataTypes.DATE },
    receipt_number: { type: DataTypes.STRING(50) },
    transaction_reference: { type: DataTypes.STRING(100) },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'payments',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const FineWaiver = sequelize.define('FineWaiver', {
    waiver_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    fine_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    waived_by: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    waived_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    waived_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE }
  }, {
    tableName: 'fine_waivers',
    timestamps: false
  });

  return { PaymentMethod, Fine, Payment, FineWaiver };
};
