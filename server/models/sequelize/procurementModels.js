const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Supplier = sequelize.define('Supplier', {
    supplier_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    company_name: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    contact_person: { type: DataTypes.STRING(100) },
    email: { type: DataTypes.STRING(150) },
    phone: { type: DataTypes.STRING(20) },
    address: { type: DataTypes.TEXT },
    city: { type: DataTypes.STRING(50) },
    country: { type: DataTypes.STRING(50) },
    tax_id: { type: DataTypes.STRING(50) },
    status: { type: DataTypes.ENUM('active', 'inactive', 'blacklisted'), allowNull: false, defaultValue: 'active' },
    rating: { type: DataTypes.DECIMAL(3, 2) },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'suppliers',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const AcquisitionRequest = sequelize.define('AcquisitionRequest', {
    request_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    request_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    author: { type: DataTypes.STRING(255) },
    isbn: { type: DataTypes.STRING(30) },
    publisher: { type: DataTypes.STRING(150) },
    publication_year: { type: DataTypes.INTEGER },
    category: { type: DataTypes.STRING(100) },
    description: { type: DataTypes.TEXT },
    justification: { type: DataTypes.TEXT },
    status: {
      type: DataTypes.ENUM('pending', 'review', 'approved', 'rejected', 'purchased', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending'
    },
    reviewed_by: { type: DataTypes.INTEGER.UNSIGNED },
    reviewed_at: { type: DataTypes.DATE },
    review_notes: { type: DataTypes.TEXT },
    purchase_decision: { type: DataTypes.ENUM('approve', 'reject', 'pending'), allowNull: false, defaultValue: 'pending' }
  }, {
    tableName: 'acquisition_requests',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const PurchaseOrder = sequelize.define('PurchaseOrder', {
    purchase_order_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    po_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    supplier_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    order_date: { type: DataTypes.DATEONLY, allowNull: false },
    expected_delivery_date: { type: DataTypes.DATEONLY },
    status: {
      type: DataTypes.ENUM('draft', 'pending_approval', 'approved', 'sent', 'delivered', 'partially_delivered', 'cancelled'),
      allowNull: false,
      defaultValue: 'draft'
    },
    total_amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0.00 },
    currency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'USD' },
    approved_by: { type: DataTypes.INTEGER.UNSIGNED },
    approved_at: { type: DataTypes.DATE },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'purchase_orders',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const PurchaseOrderItem = sequelize.define('PurchaseOrderItem', {
    po_item_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    purchase_order_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(255), allowNull: false },
    author: { type: DataTypes.STRING(255) },
    isbn: { type: DataTypes.STRING(30) },
    publisher: { type: DataTypes.STRING(150) },
    quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    unit_price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    total_price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    received_quantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    status: {
      type: DataTypes.ENUM('ordered', 'received', 'partially_received', 'cancelled'),
      allowNull: false,
      defaultValue: 'ordered'
    }
  }, {
    tableName: 'purchase_order_items',
    timestamps: false
  });

  const Delivery = sequelize.define('Delivery', {
    delivery_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    purchase_order_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    delivery_number: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    delivery_date: { type: DataTypes.DATEONLY, allowNull: false },
    received_by: { type: DataTypes.INTEGER.UNSIGNED },
    status: { type: DataTypes.ENUM('pending', 'received', 'rejected', 'partial'), allowNull: false, defaultValue: 'pending' },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'deliveries',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Invoice = sequelize.define('Invoice', {
    invoice_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    purchase_order_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    supplier_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    invoice_number: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    invoice_date: { type: DataTypes.DATEONLY, allowNull: false },
    amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    currency: { type: DataTypes.CHAR(3), allowNull: false, defaultValue: 'USD' },
    status: { type: DataTypes.ENUM('pending', 'paid', 'disputed', 'cancelled'), allowNull: false, defaultValue: 'pending' },
    paid_date: { type: DataTypes.DATE },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'invoices',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  return { Supplier, AcquisitionRequest, PurchaseOrder, PurchaseOrderItem, Delivery, Invoice };
};
