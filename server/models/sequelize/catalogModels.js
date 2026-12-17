const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Category = sequelize.define('Category', {
    category_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    code: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT },
    parent_category_id: { type: DataTypes.INTEGER.UNSIGNED },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'categories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Subcategory = sequelize.define('Subcategory', {
    subcategory_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    category_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    code: { type: DataTypes.STRING(20), allowNull: false },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'subcategories',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Subject = sequelize.define('Subject', {
    subject_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    code: { type: DataTypes.STRING(20) },
    description: { type: DataTypes.TEXT },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'subjects',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Author = sequelize.define('Author', {
    author_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    first_name: { type: DataTypes.STRING(50), allowNull: false },
    last_name: { type: DataTypes.STRING(50), allowNull: false },
    biography: { type: DataTypes.TEXT },
    nationality: { type: DataTypes.STRING(50) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'authors',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Publisher = sequelize.define('Publisher', {
    publisher_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    address: { type: DataTypes.TEXT },
    contact_person: { type: DataTypes.STRING(100) },
    phone: { type: DataTypes.STRING(20) },
    email: { type: DataTypes.STRING(150) },
    website: { type: DataTypes.STRING(200) },
    is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'publishers',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  });

  const Book = sequelize.define('Book', {
    book_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    book_uid: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    isbn: { type: DataTypes.STRING(30), unique: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    subtitle: { type: DataTypes.STRING(255) },
    publisher_id: { type: DataTypes.INTEGER.UNSIGNED },
    category_id: { type: DataTypes.INTEGER.UNSIGNED },
    subcategory_id: { type: DataTypes.INTEGER.UNSIGNED },
    subject_id: { type: DataTypes.INTEGER.UNSIGNED },
    edition: { type: DataTypes.STRING(30) },
    publication_year: { type: DataTypes.INTEGER },
    language: { type: DataTypes.STRING(30) },
    number_of_pages: { type: DataTypes.INTEGER.UNSIGNED },
    description: { type: DataTypes.TEXT },
    acquisition_source: { type: DataTypes.STRING(100) },
    acquisition_cost: { type: DataTypes.DECIMAL(12, 2) },
    purchase_date: { type: DataTypes.DATEONLY },
    classification_number: { type: DataTypes.STRING(50) },
    total_copies: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    available_copies: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.ENUM('active', 'archived', 'withdrawn'), allowNull: false, defaultValue: 'active' },
    registered_by: { type: DataTypes.INTEGER.UNSIGNED }
  }, {
    tableName: 'books',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const BookAuthor = sequelize.define('BookAuthor', {
    book_author_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    author_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    author_order: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
    is_primary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
  }, {
    tableName: 'book_authors',
    timestamps: false
  });

  const BookTag = sequelize.define('BookTag', {
    book_tag_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tag: { type: DataTypes.STRING(50), allowNull: false }
  }, {
    tableName: 'book_tags',
    timestamps: false
  });

  const BookCopy = sequelize.define('BookCopy', {
    copy_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    book_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    copy_code: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    barcode: { type: DataTypes.STRING(50), unique: true },
    qr_code_data: { type: DataTypes.STRING(255) },
    condition: {
      type: DataTypes.ENUM('new', 'good', 'fair', 'damaged', 'withdrawn', 'lost'),
      allowNull: false,
      defaultValue: 'good'
    },
    location: { type: DataTypes.STRING(100) },
    shelf_number: { type: DataTypes.STRING(50) },
    status: {
      type: DataTypes.ENUM('available', 'borrowed', 'reserved', 'damaged', 'lost', 'withdrawn', 'repair'),
      allowNull: false,
      defaultValue: 'available'
    },
    acquisition_date: { type: DataTypes.DATEONLY },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'book_copies',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  });

  const BookConditionHistory = sequelize.define('BookConditionHistory', {
    history_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    copy_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    changed_by: { type: DataTypes.INTEGER.UNSIGNED },
    old_condition: { type: DataTypes.STRING(30) },
    new_condition: { type: DataTypes.STRING(30), allowNull: false },
    notes: { type: DataTypes.TEXT },
    changed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  }, {
    tableName: 'book_condition_history',
    timestamps: false
  });

  const InventorySession = sequelize.define('InventorySession', {
    inventory_session_id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    session_number: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    status: { type: DataTypes.ENUM('open', 'completed'), allowNull: false, defaultValue: 'open' },
    started_by: { type: DataTypes.INTEGER.UNSIGNED },
    started_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    completed_by: { type: DataTypes.INTEGER.UNSIGNED },
    completed_at: { type: DataTypes.DATE },
    notes: { type: DataTypes.TEXT }
  }, {
    tableName: 'inventory_sessions',
    timestamps: false
  });

  const InventorySessionCount = sequelize.define('InventorySessionCount', {
    inventory_count_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    inventory_session_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    copy_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    scanned_code: { type: DataTypes.STRING(50), allowNull: false },
    observed_condition: { type: DataTypes.STRING(30) },
    counted_by: { type: DataTypes.INTEGER.UNSIGNED },
    counted_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    scan_count: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 }
  }, {
    tableName: 'inventory_session_counts',
    timestamps: false
  });

  return {
    Category,
    Subcategory,
    Subject,
    Author,
    Publisher,
    Book,
    BookAuthor,
    BookTag,
    BookCopy,
    BookConditionHistory,
    InventorySession,
    InventorySessionCount
  };
};
