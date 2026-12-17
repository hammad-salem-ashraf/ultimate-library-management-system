const Copy = require('../models/Copy');
const Book = require('../models/Book');
const Audit = require('./auditService');

const CopyService = {
  async list(filters, user) {
    return Copy.findAll(filters);
  },
  async get(id, user) {
    const copy = await Copy.findById(id);
    if (!copy) throw new Error('Copy not found');
    return copy;
  },
  async create(data, user) {
    if (data.copy_code) {
      const exists = await Copy.findByCopyCode(data.copy_code);
      if (exists) throw new Error('Copy code already exists');
    }
    if (data.barcode) {
      const exists = await Copy.findByBarcode(data.barcode);
      if (exists) throw new Error('Barcode already exists');
    }
    const copy = await Copy.create(data);
    // Update book total/available copies
    await this.refreshBookCounts(copy.book_id);
    await Audit.log(user.user_id, 'COPY_CREATE', 'book_copies', copy.copy_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return copy;
  },
  async update(id, data, user) {
    const old = await Copy.findById(id);
    if (!old) throw new Error('Copy not found');
    const copy = await Copy.update(id, data);
    if(data.condition&&data.condition!==old.condition){await require('../config/db').query(`INSERT INTO book_condition_history (copy_id,changed_by,old_condition,new_condition,notes) VALUES (?,?,?,?,?)`,[id,user.user_id,old.condition,data.condition,data.notes||null]);}
    if (data.book_id !== old.book_id) {
      await this.refreshBookCounts(old.book_id);
      await this.refreshBookCounts(copy.book_id);
    } else if (data.status) {
      await this.refreshBookCounts(copy.book_id);
    }
    await Audit.log(user.user_id, 'COPY_UPDATE', 'book_copies', id, old, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return copy;
  },
  async remove(id, user) {
    const copy = await Copy.findById(id);
    if (!copy) throw new Error('Copy not found');
    const bookId = copy.book_id;
    const ok = await Copy.remove(id);
    await this.refreshBookCounts(bookId);
    await Audit.log(user.user_id, 'COPY_DELETE', 'book_copies', id, copy, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return { success: true };
  },
  async updateStatus(id, status, user) {
    const old = await Copy.findById(id);
    if (!old) throw new Error('Copy not found');
    const copy = await Copy.updateStatus(id, status);
    await this.refreshBookCounts(copy.book_id);
    await Audit.log(user.user_id, 'COPY_STATUS_UPDATE', 'book_copies', id, { status: old.status }, { status }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return copy;
  },
  async conditionHistory(id){const [rows]=await require('../config/db').query(`SELECT h.*,u.username FROM book_condition_history h LEFT JOIN users u ON u.user_id=h.changed_by WHERE h.copy_id=? ORDER BY h.changed_at DESC LIMIT 100`,[id]);return rows},
  async generateCopies(bookId, count, startNum, user) {
    const book = await Book.findById(bookId);
    if (!book) throw new Error('Book not found');
    const copies = await Copy.generateCopies(bookId, count, startNum);
    await this.refreshBookCounts(bookId);
    await Audit.log(user.user_id, 'COPIES_GENERATE', 'books', bookId, null, { count, startNum }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return copies;
  },
  async refreshBookCounts(bookId) {
    const [totalRows] = await require('../config/db').query(`SELECT COUNT(*) AS total FROM book_copies WHERE book_id = ?`, [bookId]);
    const [availRows] = await require('../config/db').query(`SELECT COUNT(*) AS avail FROM book_copies WHERE book_id = ? AND status = 'available'`, [bookId]);
    await require('../config/db').query(`UPDATE books SET total_copies = ?, available_copies = ? WHERE book_id = ?`, [totalRows[0].total, availRows[0].avail, bookId]);
  }
};

module.exports = CopyService;
