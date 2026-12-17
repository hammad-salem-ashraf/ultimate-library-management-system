const db = require('../config/db');
const crypto = require('crypto');

const Payment = {
  async findAll({ page = 1, limit = 20, status = '', user_id = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT p.*, u.username, u.first_name, u.last_name, pm.name AS method_name
      FROM payments p
      JOIN users u ON p.user_id = u.user_id
      LEFT JOIN payment_methods pm ON p.payment_method_id = pm.payment_method_id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ` AND p.status = ?`; params.push(status); }
    if (user_id) { query += ` AND p.user_id = ?`; params.push(user_id); }
    query += ` ORDER BY p.payment_date DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    return { payments: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT * FROM payments WHERE payment_id = ?`, [id]);
    return rows[0] || null;
  },
  async findByPaymentNumber(pn) {
    const [rows] = await db.query(`SELECT * FROM payments WHERE payment_number = ?`, [pn]);
    return rows[0] || null;
  },
  async create(data) {
    if(!data.fine_id)throw Object.assign(new Error('Payment must be linked to an outstanding fine'),{status:400});
    const payment_number = `PAY-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const amount = Number(data.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw Object.assign(new Error('Payment amount must be greater than zero'), { status: 400 });
    const connection = await db.getConnection();
    let paymentId;
    try {
      await connection.beginTransaction();
      if (data.fine_id) {
        const [fines] = await connection.query(`SELECT * FROM fines WHERE fine_id=? FOR UPDATE`, [data.fine_id]);
        const fine = fines[0];
        if (!fine || fine.user_id !== Number(data.user_id)) throw Object.assign(new Error('Fine not found for this account'), { status: 404 });
        const balance = Number(fine.amount) - Number(fine.paid_amount) - Number(fine.waived_amount);
        if (!['outstanding','partially_paid'].includes(fine.status) || balance <= 0) throw Object.assign(new Error('Fine has no outstanding balance'), { status: 409 });
        if (amount > balance + 0.0001) throw Object.assign(new Error('Payment exceeds the remaining fine balance'), { status: 400 });
      }
      const [result] = await connection.query(
        `INSERT INTO payments (payment_number,user_id,fine_id,payment_method_id,amount,currency,status,payment_date,receipt_number,transaction_reference,notes)
         VALUES (?,?,?,?,?,'USD','pending',NOW(),?,?,?)`,
        [payment_number,data.user_id,data.fine_id||null,data.payment_method_id||null,amount,data.receipt_number||null,data.transaction_reference||null,data.notes||null]);
      paymentId = result.insertId;
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
    return this.findById(paymentId);
  },
  async verify(id, verifiedBy) {
    const connection = await db.getConnection();
    let payment;
    try {
      await connection.beginTransaction();
      const [payments] = await connection.query(`SELECT * FROM payments WHERE payment_id=? FOR UPDATE`, [id]);
      payment = payments[0];
      if (!payment) throw Object.assign(new Error('Payment not found'), { status: 404 });
      if (payment.status !== 'pending') throw Object.assign(new Error(`Only pending payments can be verified (current: ${payment.status})`), { status: 409 });
      if (payment.fine_id) {
        const [fines] = await connection.query(`SELECT * FROM fines WHERE fine_id=? FOR UPDATE`, [payment.fine_id]);
        const fine = fines[0];
        if (!fine) throw Object.assign(new Error('Associated fine not found'), { status: 409 });
        const updatedPaid = Number(fine.paid_amount) + Number(payment.amount);
        const remaining = Number(fine.amount) - updatedPaid - Number(fine.waived_amount);
        if (remaining < -0.0001) throw Object.assign(new Error('Verified amount exceeds the remaining fine balance'), { status: 409 });
        const status = remaining <= 0.0001 ? 'paid' : 'partially_paid';
        await connection.query(`UPDATE fines SET paid_amount=?,status=?,paid_date=IF(?='paid',NOW(),paid_date) WHERE fine_id=?`, [updatedPaid,status,status,fine.fine_id]);
      }
      const receipt=payment.receipt_number||`RCP-${payment.payment_number}`;
      await connection.query(`UPDATE payments SET status='verified',verified_by=?,verified_at=NOW(),receipt_number=? WHERE payment_id=?`, [verifiedBy,receipt,id]);
      await connection.commit();
    } catch (e) { await connection.rollback(); throw e; } finally { connection.release(); }
    return this.findById(id);
  },
  async reject(id, verifiedBy) {
    const [result] = await db.query(`UPDATE payments SET status='rejected',verified_by=?,verified_at=NOW() WHERE payment_id=? AND status='pending'`, [verifiedBy,id]);
    if (!result.affectedRows) throw Object.assign(new Error('Payment not found or no longer pending'), { status: 409 });
    return this.findById(id);
  },
  async dailyReport(date) {
    const [rows] = await db.query(
      `SELECT SUM(amount) AS total, COUNT(*) AS count FROM payments WHERE status = 'verified' AND DATE(payment_date) = ?`, [date]);
    return rows[0];
  }
};

module.exports = Payment;
