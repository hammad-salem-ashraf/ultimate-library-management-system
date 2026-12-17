const db = require('../config/db');
const crypto = require('crypto');

const Copy = {
  async findAll({ page = 1, limit = 50, book_id = '', status = '', condition = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT bc.*, b.title AS book_title, b.book_uid AS book_uid
      FROM book_copies bc JOIN books b ON bc.book_id = b.book_id
      WHERE 1=1
    `;
    const params = [];
    if (book_id) { query += ` AND bc.book_id = ?`; params.push(book_id); }
    if (status) { query += ` AND bc.status = ?`; params.push(status); }
    if (condition) { query += ` AND bc.condition = ?`; params.push(condition); }
    query += ` ORDER BY bc.copy_code LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    return { copies: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT bc.*, b.title AS book_title FROM book_copies bc JOIN books b ON bc.book_id=b.book_id WHERE bc.copy_id = ?`, [id]);
    return rows[0] || null;
  },
  async findByCopyCode(code) {
    const [rows] = await db.query(`SELECT * FROM book_copies WHERE copy_code = ?`, [code]);
    return rows[0] || null;
  },
  async findByBarcode(barcode) {
    const [rows] = await db.query(`SELECT * FROM book_copies WHERE barcode = ?`, [barcode]);
    return rows[0] || null;
  },
  async create(data) {
    const copy_code = data.copy_code || `COPY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const barcode = data.barcode || `BC-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const qr_data = data.qr_code_data || `LIB-COPY-${copy_code}`;
    const [result] = await db.query(
      `INSERT INTO book_copies (book_id, copy_code, barcode, qr_code_data, condition, location, shelf_number, status, acquisition_date, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [data.book_id, copy_code, barcode, qr_data, data.condition || 'good', data.location, data.shelf_number, data.status || 'available', data.acquisition_date, data.notes]);
    return this.findById(result.insertId);
  },
  async update(id, data) {
    const fields = [], values = [];
    const allowed = ['book_id','copy_code','barcode','qr_code_data','condition','location','shelf_number','status','acquisition_date','notes'];
    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
    }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await db.query(`UPDATE book_copies SET ${fields.join(', ')} WHERE copy_id = ?`, values);
    return this.findById(id);
  },
  async remove(id) {
    const [result] = await db.query(`DELETE FROM book_copies WHERE copy_id = ?`, [id]);
    return result.affectedRows > 0;
  },
  async updateStatus(copyId, status) {
    await db.query(`UPDATE book_copies SET status = ? WHERE copy_id = ?`, [status, copyId]);
    return this.findById(copyId);
  },
  async generateCopies(bookId, count, startNum = 1) {
    const copies = [];
    for (let i = 0; i < count; i++) {
      const num = String(startNum + i).padStart(3, '0');
      const copy_code = `COPY-${bookId}-${num}`;
      const barcode = `BC-${bookId}-${num}`;
      const qr_data = `LIB-COPY-${copy_code}`;
      const [result] = await db.query(
        `INSERT INTO book_copies (book_id, copy_code, barcode, qr_code_data, condition, status) VALUES (?,?,?,?,'good','available')`,
        [bookId, copy_code, barcode, qr_data]);
      copies.push(await this.findById(result.insertId));
    }
    return copies;
  }
};

module.exports = Copy;
