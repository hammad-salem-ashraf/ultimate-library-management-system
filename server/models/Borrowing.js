const db = require('../config/db');
const crypto = require('crypto');
const {addDays}=require('../utils/libraryPolicy');

const Borrowing = {
  async findAll({ page = 1, limit = 20, search = '', status = '', user_id = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT br.*, u.username, u.first_name, u.last_name, u.email,
             li.first_name AS librarian_first, li.last_name AS librarian_last
      FROM borrowings br
      JOIN users u ON br.user_id = u.user_id
      LEFT JOIN users li ON br.librarian_id = li.user_id
      WHERE 1=1
    `;
    const params = [];
    if (search) {
      query += ` AND (br.transaction_number LIKE ? OR u.username LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (status) { query += ` AND br.status = ?`; params.push(status); }
    if (user_id) { query += ` AND br.user_id = ?`; params.push(user_id); }
    query += ` ORDER BY br.created_at DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    if(rows.length){
      const ids=rows.map(row=>row.borrowing_id);
      const [items]=await db.query(`SELECT bi.*,bc.copy_code,bc.barcode,b.title AS book_title,b.book_uid FROM borrowing_items bi JOIN book_copies bc ON bc.copy_id=bi.copy_id JOIN books b ON b.book_id=bc.book_id WHERE bi.borrowing_id IN (?) ORDER BY bi.due_date`,[ids]);
      const grouped=new Map();for(const item of items){if(!grouped.has(item.borrowing_id))grouped.set(item.borrowing_id,[]);grouped.get(item.borrowing_id).push(item)}
      for(const row of rows)row.items=grouped.get(row.borrowing_id)||[];
    }
    return { borrowings: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT * FROM borrowings WHERE borrowing_id = ?`, [id]);
    return rows[0] || null;
  },
  async findByTransactionNumber(tn) {
    const [rows] = await db.query(`SELECT * FROM borrowings WHERE transaction_number = ?`, [tn]);
    return rows[0] || null;
  },
  async getItems(borrowingId) {
    const [rows] = await db.query(
      `SELECT bi.*, bc.copy_code, bc.barcode, b.title AS book_title, b.book_uid
       FROM borrowing_items bi
       JOIN book_copies bc ON bi.copy_id = bc.copy_id
       JOIN books b ON bc.book_id = b.book_id
       WHERE bi.borrowing_id = ?`, [borrowingId]);
    return rows;
  },
  async create(data, librarianId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      let reservationId=null,reservedCopyId=null;
      if(data.reservation_id){
        const [reservationRows]=await connection.query(`SELECT * FROM reservations WHERE reservation_id=? AND user_id=? AND status='approved' AND expiration_date>NOW() FOR UPDATE`,[data.reservation_id,data.user_id]);
        if(!reservationRows.length||!reservationRows[0].copy_id)throw Object.assign(new Error('Approved reservation is no longer available for checkout'),{status:409});
        reservationId=reservationRows[0].reservation_id;reservedCopyId=reservationRows[0].copy_id;data.items=[{copy_id:reservedCopyId}];
      }
      const uniqueCopyIds = [...new Set((data.items || []).map((item) => Number(item.copy_id)))];
      if (!uniqueCopyIds.length || uniqueCopyIds.length !== data.items.length || uniqueCopyIds.some((id) => !Number.isInteger(id) || id <= 0)) {
        throw Object.assign(new Error('Choose one or more unique valid book copies'), { status: 400 });
      }
      const [users] = await connection.query(`SELECT status FROM users WHERE user_id=? FOR UPDATE`, [data.user_id]);
      if (!users.length || users[0].status !== 'active') throw Object.assign(new Error('Borrower account is not active'), { status: 409 });
      const [fineRows] = await connection.query(`SELECT COALESCE(SUM(amount-paid_amount-waived_amount),0) AS balance FROM fines WHERE user_id=? AND status IN ('outstanding','partially_paid')`, [data.user_id]);
      if (Number(fineRows[0].balance) > 0) throw Object.assign(new Error('Borrower has an outstanding fine balance'), { status: 409 });
      const [activeRows] = await connection.query(
        `SELECT COUNT(*) AS total FROM borrowing_items bi JOIN borrowings br ON br.borrowing_id=bi.borrowing_id WHERE br.user_id=? AND bi.status IN ('issued','overdue')`, [data.user_id]);
      const [limitRows] = await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='max_borrow_limit'`);
      const maxLimit = Math.max(1, Number.parseInt(limitRows[0]?.setting_value, 10) || 5);
      if (Number(activeRows[0].total) + uniqueCopyIds.length > maxLimit) throw Object.assign(new Error('Borrower would exceed the active item limit'), { status: 409 });
      const [periodRows] = await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='borrowing_period_days'`);
      const days = Math.max(1, Number.parseInt(periodRows[0]?.setting_value, 10) || 14);
      const transaction_number = `BRW-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      const borrowDate = new Date();
      const dueDate = addDays(borrowDate,days);

      const [brResult] = await connection.query(
        `INSERT INTO borrowings (transaction_number, user_id, librarian_id, borrow_date, due_date, status, notes)
         VALUES (?,?,?,?,?,'active',?)`,
        [transaction_number, data.user_id, librarianId, borrowDate, dueDate, data.notes]);
      const borrowingId = brResult.insertId;

      for (const item of data.items) {
        const isReserved=reservationId&&Number(item.copy_id)===Number(reservedCopyId);
        const copy = await connection.query(`SELECT * FROM book_copies WHERE copy_id = ? AND (status='available' OR (?=1 AND status='reserved')) FOR UPDATE`, [item.copy_id,isReserved?1:0]);
        if (copy[0].length === 0) throw new Error(`Copy ${item.copy_code || item.copy_id} is not available`);
        await connection.query(
          `INSERT INTO borrowing_items (borrowing_id, copy_id, issue_date, due_date, status, condition_at_issue)
           VALUES (?,?,NOW(),?,'issued',?)`,
          [borrowingId, item.copy_id, dueDate, item.condition_at_issue || 'good']);
        await connection.query(`UPDATE book_copies SET status = 'borrowed' WHERE copy_id = ?`, [item.copy_id]);
        if(!isReserved)await connection.query(`UPDATE books SET available_copies=GREATEST(available_copies-1,0) WHERE book_id=?`, [copy[0][0].book_id]);
      }
      if(reservationId)await connection.query(`UPDATE reservations SET status='fulfilled' WHERE reservation_id=?`,[reservationId]);
      await connection.commit();
      return this.findById(borrowingId);
    } catch (e) {
      await connection.rollback();
      throw e;
    } finally {
      connection.release();
    }
  },
  async updateStatus(id, status, notes) {
    await db.query(`UPDATE borrowings SET status = ?, notes = COALESCE(?, notes) WHERE borrowing_id = ?`, [status, notes, id]);
    return this.findById(id);
  }
};

module.exports = Borrowing;
