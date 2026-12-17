const { sequelize, Sequelize, testSequelizeConnection } = require('../../config/sequelize');

const authModels = require('./authModels')(sequelize);
const institutionModels = require('./institutionModels')(sequelize);
const catalogModels = require('./catalogModels')(sequelize);
const circulationModels = require('./circulationModels')(sequelize);
const financeModels = require('./financeModels')(sequelize);
const procurementModels = require('./procurementModels')(sequelize);
const digitalModels = require('./digitalModels')(sequelize);
const communityModels = require('./communityModels')(sequelize);
const operationsModels = require('./operationsModels')(sequelize);
const adminModels = require('./adminModels')(sequelize);

const models = {
  ...authModels,
  ...institutionModels,
  ...catalogModels,
  ...circulationModels,
  ...financeModels,
  ...procurementModels,
  ...digitalModels,
  ...communityModels,
  ...operationsModels,
  ...adminModels
};

const {
  Role, Permission, RolePermission, User, UserRole, UserSession, LoginHistory,
  Department, AcademicYear, Course, Student, Staff,
  Category, Subcategory, Subject, Author, Publisher, Book, BookAuthor, BookTag,
  BookCopy, BookConditionHistory, InventorySession, InventorySessionCount,
  Borrowing, BorrowingItem, ReturnRecord, Renewal, Reservation,
  PaymentMethod, Fine, Payment, FineWaiver,
  Supplier, AcquisitionRequest, PurchaseOrder, PurchaseOrderItem, Delivery, Invoice,
  ResourceCategory, DigitalResource, ResourceAccessLog, Download,
  NotificationTemplate, Notification, Faq, Announcement, Feedback, Complaint,
  LibraryAsset, AssetMaintenance, ReadingRoom, StudySeat, RoomReservation, VisitorLog,
  AuditLog, SystemSetting, BackupLog
} = models;

// 1. Auth & RBAC Associations
Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'role_id', otherKey: 'permission_id' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permission_id', otherKey: 'role_id' });
User.belongsToMany(Role, { through: UserRole, foreignKey: 'user_id', otherKey: 'role_id' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'role_id', otherKey: 'user_id' });
User.hasMany(UserSession, { foreignKey: 'user_id' });
UserSession.belongsTo(User, { foreignKey: 'user_id' });
User.hasMany(LoginHistory, { foreignKey: 'user_id' });
LoginHistory.belongsTo(User, { foreignKey: 'user_id' });

// 2. Institutional Associations
Department.hasMany(Course, { foreignKey: 'department_id' });
Course.belongsTo(Department, { foreignKey: 'department_id' });
User.hasOne(Student, { foreignKey: 'user_id' });
Student.belongsTo(User, { foreignKey: 'user_id' });
Student.belongsTo(Department, { foreignKey: 'department_id' });
Student.belongsTo(Course, { foreignKey: 'course_id' });
Student.belongsTo(AcademicYear, { foreignKey: 'academic_year_id' });
User.hasOne(Staff, { foreignKey: 'user_id' });
Staff.belongsTo(User, { foreignKey: 'user_id' });
Staff.belongsTo(Department, { foreignKey: 'department_id' });

// 3. Catalog & Inventory Associations
Category.hasMany(Category, { as: 'subcategoriesList', foreignKey: 'parent_category_id' });
Category.belongsTo(Category, { as: 'parentCategory', foreignKey: 'parent_category_id' });
Category.hasMany(Subcategory, { foreignKey: 'category_id' });
Subcategory.belongsTo(Category, { foreignKey: 'category_id' });

Book.belongsTo(Publisher, { foreignKey: 'publisher_id' });
Publisher.hasMany(Book, { foreignKey: 'publisher_id' });
Book.belongsTo(Category, { foreignKey: 'category_id' });
Category.hasMany(Book, { foreignKey: 'category_id' });
Book.belongsTo(Subcategory, { foreignKey: 'subcategory_id' });
Book.belongsTo(Subject, { foreignKey: 'subject_id' });
Book.belongsTo(User, { as: 'registrar', foreignKey: 'registered_by' });

Book.belongsToMany(Author, { through: BookAuthor, foreignKey: 'book_id', otherKey: 'author_id' });
Author.belongsToMany(Book, { through: BookAuthor, foreignKey: 'author_id', otherKey: 'book_id' });
Book.hasMany(BookTag, { foreignKey: 'book_id' });
BookTag.belongsTo(Book, { foreignKey: 'book_id' });
Book.hasMany(BookCopy, { foreignKey: 'book_id' });
BookCopy.belongsTo(Book, { foreignKey: 'book_id' });
BookCopy.hasMany(BookConditionHistory, { foreignKey: 'copy_id' });
BookConditionHistory.belongsTo(BookCopy, { foreignKey: 'copy_id' });
InventorySession.hasMany(InventorySessionCount, { foreignKey: 'inventory_session_id' });
InventorySessionCount.belongsTo(InventorySession, { foreignKey: 'inventory_session_id' });
InventorySessionCount.belongsTo(BookCopy, { foreignKey: 'copy_id' });

// 4. Circulation Associations
Borrowing.belongsTo(User, { as: 'member', foreignKey: 'user_id' });
Borrowing.belongsTo(User, { as: 'librarian', foreignKey: 'librarian_id' });
Borrowing.hasMany(BorrowingItem, { foreignKey: 'borrowing_id' });
BorrowingItem.belongsTo(Borrowing, { foreignKey: 'borrowing_id' });
BorrowingItem.belongsTo(BookCopy, { foreignKey: 'copy_id' });
BookCopy.hasMany(BorrowingItem, { foreignKey: 'copy_id' });
Borrowing.hasMany(ReturnRecord, { foreignKey: 'borrowing_id' });
ReturnRecord.belongsTo(Borrowing, { foreignKey: 'borrowing_id' });
ReturnRecord.belongsTo(BorrowingItem, { foreignKey: 'return_item_id' });
BorrowingItem.hasMany(Renewal, { foreignKey: 'borrowing_item_id' });
Renewal.belongsTo(BorrowingItem, { foreignKey: 'borrowing_item_id' });

Reservation.belongsTo(Book, { foreignKey: 'book_id' });
Book.hasMany(Reservation, { foreignKey: 'book_id' });
Reservation.belongsTo(User, { as: 'member', foreignKey: 'user_id' });
Reservation.belongsTo(BookCopy, { foreignKey: 'copy_id' });

// 5. Financial Associations
Fine.belongsTo(User, { foreignKey: 'user_id' });
Fine.belongsTo(Borrowing, { foreignKey: 'borrowing_id' });
Fine.hasMany(Payment, { foreignKey: 'fine_id' });
Fine.hasMany(FineWaiver, { foreignKey: 'fine_id' });
Payment.belongsTo(Fine, { foreignKey: 'fine_id' });
Payment.belongsTo(User, { foreignKey: 'user_id' });
Payment.belongsTo(PaymentMethod, { foreignKey: 'payment_method_id' });
FineWaiver.belongsTo(Fine, { foreignKey: 'fine_id' });

// 6. Procurement Associations
AcquisitionRequest.belongsTo(User, { foreignKey: 'user_id' });
Supplier.hasMany(PurchaseOrder, { foreignKey: 'supplier_id' });
PurchaseOrder.belongsTo(Supplier, { foreignKey: 'supplier_id' });
PurchaseOrder.hasMany(PurchaseOrderItem, { foreignKey: 'purchase_order_id' });
PurchaseOrderItem.belongsTo(PurchaseOrder, { foreignKey: 'purchase_order_id' });
PurchaseOrder.hasMany(Delivery, { foreignKey: 'purchase_order_id' });
Delivery.belongsTo(PurchaseOrder, { foreignKey: 'purchase_order_id' });
PurchaseOrder.hasMany(Invoice, { foreignKey: 'purchase_order_id' });
Invoice.belongsTo(PurchaseOrder, { foreignKey: 'purchase_order_id' });

// 7. Digital Library Associations
ResourceCategory.hasMany(DigitalResource, { foreignKey: 'resource_category_id' });
DigitalResource.belongsTo(ResourceCategory, { foreignKey: 'resource_category_id' });
DigitalResource.belongsTo(User, { as: 'uploader', foreignKey: 'uploaded_by' });
DigitalResource.hasMany(ResourceAccessLog, { foreignKey: 'resource_id' });
DigitalResource.hasMany(Download, { foreignKey: 'resource_id' });

// 8. Community & Notifications
Notification.belongsTo(User, { foreignKey: 'user_id' });
Notification.belongsTo(NotificationTemplate, { foreignKey: 'template_id' });
Announcement.belongsTo(User, { as: 'author', foreignKey: 'created_by' });
Feedback.belongsTo(User, { foreignKey: 'user_id' });
Complaint.belongsTo(User, { foreignKey: 'user_id' });

// 9. Operations & Facilities
LibraryAsset.hasMany(AssetMaintenance, { foreignKey: 'asset_id' });
AssetMaintenance.belongsTo(LibraryAsset, { foreignKey: 'asset_id' });
ReadingRoom.hasMany(StudySeat, { foreignKey: 'room_id' });
StudySeat.belongsTo(ReadingRoom, { foreignKey: 'room_id' });
ReadingRoom.hasMany(RoomReservation, { foreignKey: 'room_id' });
RoomReservation.belongsTo(ReadingRoom, { foreignKey: 'room_id' });
RoomReservation.belongsTo(StudySeat, { foreignKey: 'seat_id' });
RoomReservation.belongsTo(User, { foreignKey: 'user_id' });
VisitorLog.belongsTo(User, { foreignKey: 'user_id' });

// 10. Administration
AuditLog.belongsTo(User, { foreignKey: 'user_id' });
SystemSetting.belongsTo(User, { as: 'updater', foreignKey: 'updated_by' });
BackupLog.belongsTo(User, { as: 'creator', foreignKey: 'created_by' });

module.exports = {
  sequelize,
  Sequelize,
  testSequelizeConnection,
  ...models
};
