const Borrowing = require('../models/Borrowing');
const Copy = require('../models/Copy');
const Fine = require('../models/Fine');
const Audit = require('./auditService');

const BorrowingService = {
  async list(filters, user) {
    return Borrowing.findAll(filters);
  },
  async get(id, user) {
    const borrowing = await Borrowing.findById(id);
    if (!borrowing) throw new Error('Borrowing not found');
    borrowing.items = await Borrowing.getItems(id);
    await Audit.log(user.user_id, 'BORROWING_VIEW', 'borrowings', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return borrowing;
  },
  async create(data, user) {
    // Check user eligibility
    const [userRows] = await require('../config/db').query(`SELECT status FROM users WHERE user_id = ?`, [data.user_id]);
    if (userRows.length === 0) throw new Error('User not found');
    if (userRows[0].status === 'suspended') throw new Error('User is suspended');
    if (userRows[0].status === 'deactivated' || userRows[0].status === 'archived') throw new Error('User account is not active');

    // Check outstanding fines
    const outstanding = await Fine.outstandingByUser(data.user_id);
    if (outstanding > 0) throw new Error('User has outstanding fines. Please clear them before borrowing.');

    // Check borrow limit
    const [active] = await require('../config/db').query(
      `SELECT COUNT(*) AS c FROM borrowings WHERE user_id = ? AND status = 'active'`, [data.user_id]);
    const [limitRow] = await require('../config/db').query(`SELECT setting_value FROM system_settings WHERE setting_key = 'max_borrow_limit'`);
    const maxLimit = parseInt(limitRow[0]?.setting_value) || 5;
    if (active[0].c >= maxLimit) throw new Error('User has reached maximum borrow limit');

    const librarian=(user.roles||[]).some(role=>['administrator','librarian'].includes(role));
    const borrowing = await Borrowing.create(data, librarian ? user.user_id : null);
    await Audit.log(user.user_id, 'BORROWING_CREATE', 'borrowings', borrowing.borrowing_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return borrowing;
  },
  async updateStatus(id, status, notes, user) {
    const borrowing = await Borrowing.updateStatus(id, status, notes);
    await Audit.log(user.user_id, `BORROWING_STATUS_${status.toUpperCase()}`, 'borrowings', id, { status }, { status, notes }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return borrowing;
  }
};

module.exports = BorrowingService;
