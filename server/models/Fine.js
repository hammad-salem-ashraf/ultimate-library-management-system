const db = require('../config/db');

const Fine = {
  async findAll({ page = 1, limit = 20, status = '', user_id = '', fine_type = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT f.*, u.username, u.first_name, u.last_name
      FROM fines f JOIN users u ON f.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ` AND f.status = ?`; params.push(status); }
    if (user_id) { query += ` AND f.user_id = ?`; params.push(user_id); }
    if (fine_type) { query += ` AND f.fine_type = ?`; params.push(fine_type); }
    query += ` ORDER BY f.generated_date DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    return { fines: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT * FROM fines WHERE fine_id = ?`, [id]);
    return rows[0] || null;
  },
  async findByUser(userId, status = '') {
    let query = `SELECT * FROM fines WHERE user_id = ?`;
    const params = [userId];
    if (status) { query += ` AND status = ?`; params.push(status); }
    query += ` ORDER BY generated_date DESC`;
    const [rows] = await db.query(query, params);
    return rows;
  },
  async create(data) {
    const [result] = await db.query(
      `INSERT INTO fines (user_id, borrowing_id, return_id, fine_type, amount, status, generated_date, due_date, notes)
       VALUES (?,?,?,?,?,'outstanding',NOW(),?,?)`,
      [data.user_id, data.borrowing_id || null, data.return_id || null, data.fine_type, data.amount, data.due_date || null, data.notes || null]);
    return this.findById(result.insertId);
  },
  async update(id, data) {
    const fields = [], values = [];
    const allowed = ['amount','status','paid_amount','waived_amount','due_date','waived_by','waiver_reason','notes'];
    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
    }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await db.query(`UPDATE fines SET ${fields.join(', ')} WHERE fine_id = ?`, values);
    return this.findById(id);
  },
  async markPaid(id, paidAmount, userId) {
    const fine = await this.findById(id);
    if (!fine) throw new Error('Fine not found');
    const newPaid = parseFloat(fine.paid_amount) + parseFloat(paidAmount);
    let status = fine.status;
    if (newPaid >= parseFloat(fine.amount)) status = 'paid';
    else status = 'partially_paid';
    await db.query(`UPDATE fines SET paid_amount = ?, status = ?, paid_date = NOW() WHERE fine_id = ?`, [newPaid, status, id]);
    return this.findById(id);
  },
  async waive(id, waivedAmount, reason, waivedBy, approvedBy) {
    const amount=Number(waivedAmount);
    if(!Number.isFinite(amount)||amount<=0)throw Object.assign(new Error('Waiver amount must be greater than zero'),{status:400});
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [fineRows]=await connection.query(`SELECT * FROM fines WHERE fine_id=? FOR UPDATE`,[id]);
      const fine=fineRows[0];
      if(!fine)throw Object.assign(new Error('Fine not found'),{status:404});
      const remaining=Number(fine.amount)-Number(fine.paid_amount)-Number(fine.waived_amount);
      if(amount>remaining+0.0001)throw Object.assign(new Error('Waiver exceeds the remaining fine balance'),{status:400});
      await connection.query(
        `INSERT INTO fine_waivers (fine_id, waived_by, waived_amount, reason, waived_at, approved_by, approved_at)
         VALUES (?,?,?,?,NOW(),?,NOW())`,
        [id, waivedBy, amount, reason, approvedBy]);
      const newWaived = Number(fine.waived_amount) + amount;
      const newBalance = Number(fine.amount) - Number(fine.paid_amount) - newWaived;
      const status = newBalance <= 0.0001 ? (Number(fine.paid_amount)>0 ? 'paid' : 'waived') : (Number(fine.paid_amount)>0 ? 'partially_paid' : 'outstanding');
      await connection.query(`UPDATE fines SET waived_amount = ?, status = ?, waived_by=?, waiver_reason=?, waived_date = NOW() WHERE fine_id = ?`, [newWaived, status,waivedBy,reason,id]);
      await connection.commit();
    } catch (e) { await connection.rollback(); throw e; } finally { connection.release(); }
    return this.findById(id);
  },
  async outstandingByUser(userId) {
    const [rows] = await db.query(
      `SELECT SUM(amount - paid_amount - waived_amount) AS total FROM fines WHERE user_id = ? AND status IN ('outstanding','partially_paid')`, [userId]);
    return parseFloat(rows[0].total || 0);
  }
};

module.exports = Fine;
