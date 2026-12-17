const db = require('../config/db');
const {calculateFine}=require('../utils/libraryPolicy');

const Return = {
  async findAll({ page = 1, limit = 20, search = '', user_id = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT r.*, br.transaction_number, u.username, u.first_name, u.last_name,
             li.first_name AS librarian_first, li.last_name AS librarian_last
      FROM returns r
      JOIN borrowings br ON r.borrowing_id = br.borrowing_id
      JOIN users u ON br.user_id = u.user_id
      LEFT JOIN users li ON r.librarian_id = li.user_id
      WHERE 1=1
    `;
    const params = [];
    if (search) {
      query += ` AND (br.transaction_number LIKE ? OR u.username LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like);
    }
    if (user_id) { query += ` AND br.user_id = ?`; params.push(user_id); }
    query += ` ORDER BY r.return_date DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    return { returns: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT r.*,br.user_id FROM returns r JOIN borrowings br ON br.borrowing_id=r.borrowing_id WHERE r.return_id = ?`, [id]);
    return rows[0] || null;
  },
  async create(data, librarianId) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [borrowing] = await connection.query(`SELECT * FROM borrowings WHERE borrowing_id = ? FOR UPDATE`, [data.borrowing_id]);
      if (borrowing.length === 0) throw new Error('Borrowing not found');
      const [item] = await connection.query(`SELECT * FROM borrowing_items WHERE borrowing_item_id = ? AND borrowing_id = ? FOR UPDATE`, [data.return_item_id || 0, data.borrowing_id]);
      if (item.length === 0) throw new Error('Borrowing item not found');
      if (!['issued','overdue'].includes(item[0].status)) throw Object.assign(new Error('This copy has already been returned or closed'), { status: 409 });

      const receipt_number = `RET-${require('crypto').randomBytes(6).toString('hex').toUpperCase()}`;
      const [rateRows] = await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='overdue_fine_per_day'`);
      const fineRate = Math.max(0, Number(rateRows[0]?.setting_value ?? 1));
      const fineAmount = calculateFine(item[0].due_date,new Date(),fineRate);

      const [retResult] = await connection.query(
        `INSERT INTO returns (borrowing_id, return_item_id, librarian_id, return_date, condition, missing_components, damage_notes, fine_applied, receipt_number)
         VALUES (?,?,?,NOW(),?,?,?,?,?)`,
        [data.borrowing_id, data.return_item_id, librarianId, data.condition, data.missing_components ? 1 : 0, data.damage_notes || null, fineAmount, receipt_number]);

      const copyStatus = data.condition === 'damaged' || data.missing_components ? 'damaged' : 'available';
      await connection.query(`UPDATE borrowing_items SET return_date = NOW(), status = 'returned', condition_at_return = ? WHERE borrowing_item_id = ?`, [data.condition, item[0].borrowing_item_id]);
      const [copyRows] = await connection.query(`SELECT book_id,condition FROM book_copies WHERE copy_id=? FOR UPDATE`, [item[0].copy_id]);
      let finalCopyStatus=copyStatus,reservationUserId=null;
      if(copyStatus==='available'){
        const [waiting]=await connection.query(`SELECT reservation_id,user_id FROM reservations WHERE book_id=? AND status='pending' ORDER BY queue_position,reservation_date LIMIT 1 FOR UPDATE`,[copyRows[0].book_id]);
        if(waiting.length){
          finalCopyStatus='reserved';reservationUserId=waiting[0].user_id;
          await connection.query(`UPDATE reservations SET status='approved',copy_id=?,approved_by=?,approved_at=NOW(),expiration_date=DATE_ADD(NOW(),INTERVAL 7 DAY),notification_sent=1 WHERE reservation_id=?`,[item[0].copy_id,librarianId,waiting[0].reservation_id]);
        }
      }
      await connection.query(`UPDATE book_copies SET status = ?, condition=IF(?='damaged','damaged',condition) WHERE copy_id = ?`, [finalCopyStatus,finalCopyStatus,item[0].copy_id]);
      if(finalCopyStatus==='damaged'&&copyRows[0].condition!=='damaged')await connection.query(`INSERT INTO book_condition_history(copy_id,changed_by,old_condition,new_condition,notes) VALUES(?,?,?,'damaged',?)`,[item[0].copy_id,librarianId,copyRows[0].condition,data.damage_notes||'Marked damaged during return']);
      await connection.query(`UPDATE books SET available_copies=available_copies+? WHERE book_id=?`, [finalCopyStatus === 'available' ? 1 : 0,copyRows[0].book_id]);

      // Update borrowing status if all items returned
      const [[openItems]] = await connection.query(`SELECT COUNT(*) AS total FROM borrowing_items WHERE borrowing_id=? AND status IN ('issued','overdue')`, [data.borrowing_id]);
      if (openItems.total === 0) await connection.query(`UPDATE borrowings SET return_date = NOW(), status = 'returned' WHERE borrowing_id = ?`, [data.borrowing_id]);
      else await connection.query(`UPDATE borrowings SET status=IF(due_date<NOW(),'overdue','active') WHERE borrowing_id=?`, [data.borrowing_id]);

      // Create fine if overdue
      let fine = null;
      let fineId = null;
      if (fineAmount > 0) {
        const [fineResult] = await connection.query(
          `INSERT INTO fines (user_id, borrowing_id, return_id, fine_type, amount, status, generated_date, due_date)
           VALUES (?,?,?,'overdue',?,'outstanding',NOW(),DATE_ADD(NOW(), INTERVAL 7 DAY))`,
          [borrowing[0].user_id, data.borrowing_id, retResult.insertId, fineAmount]);
        fineId=fineResult.insertId;
        await connection.query(`UPDATE returns SET fine_id=? WHERE return_id=?`,[fineId,retResult.insertId]);
      }

      await connection.commit();
      if(fineId)fine=await this.findFineById(fineId);
      return { retResult: retResult.insertId, receipt_number, fineAmount, fine, reservationUserId };
    } catch (e) {
      await connection.rollback();
      throw e;
    } finally {
      connection.release();
    }
  },
  async findFineById(id) {
    const [rows] = await db.query(`SELECT * FROM fines WHERE fine_id = ?`, [id]);
    return rows[0] || null;
  }
};

module.exports = Return;
