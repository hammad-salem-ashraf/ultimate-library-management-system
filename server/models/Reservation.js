const db = require('../config/db');
const crypto = require('crypto');

const Reservation = {
  async findAll({ page = 1, limit = 20, status = '', user_id = '', book_id = '' } = {}) {
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT r.*, b.title AS book_title, b.book_uid, u.username, u.first_name, u.last_name
      FROM reservations r
      JOIN books b ON r.book_id = b.book_id
      JOIN users u ON r.user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];
    if (status) { query += ` AND r.status = ?`; params.push(status); }
    if (user_id) { query += ` AND r.user_id = ?`; params.push(user_id); }
    if (book_id) { query += ` AND r.book_id = ?`; params.push(book_id); }
    query += ` ORDER BY r.queue_position ASC, r.reservation_date ASC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);
    const [rows] = await db.query(query, params);
    return { reservations: rows };
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT * FROM reservations WHERE reservation_id = ?`, [id]);
    return rows[0] || null;
  },
  async findByReservationNumber(rn) {
    const [rows] = await db.query(`SELECT * FROM reservations WHERE reservation_number = ?`, [rn]);
    return rows[0] || null;
  },
  async getQueue(bookId) {
    const [rows] = await db.query(
      `SELECT r.*, u.username, u.first_name, u.last_name FROM reservations r JOIN users u ON r.user_id=u.user_id
       WHERE r.book_id = ? AND r.status IN ('pending','approved') ORDER BY r.queue_position ASC`, [bookId]);
    return rows;
  },
  async create(data, userId) {
    const connection=await db.getConnection();let reservationId;
    try{
      await connection.beginTransaction();
      const [books]=await connection.query(`SELECT book_id FROM books WHERE book_id=? AND status='active' FOR UPDATE`,[data.book_id]);
      if(!books.length)throw Object.assign(new Error('Active book title not found'),{status:404});
      const [users]=await connection.query(`SELECT status FROM users WHERE user_id=? FOR UPDATE`,[userId]);
      if(!users.length||users[0].status!=='active')throw Object.assign(new Error('Account is not active'),{status:403});
      const [existing]=await connection.query(`SELECT reservation_id FROM reservations WHERE book_id=? AND user_id=? AND status IN ('pending','approved')`,[data.book_id,userId]);
      if(existing.length)throw Object.assign(new Error('You already have an active reservation for this book'),{status:409});
      const [[max]]=await connection.query(`SELECT COALESCE(MAX(queue_position),0) AS maxq FROM reservations WHERE book_id=? AND status IN ('pending','approved')`,[data.book_id]);
      const queuePosition=Number(max.maxq)+1;
      const reservation_number=`RES-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      const expiration=new Date(Date.now()+7*86400000);
      const [result]=await connection.query(`INSERT INTO reservations (reservation_number,book_id,user_id,copy_id,queue_position,reservation_date,expiration_date,status) VALUES (?,?,?,NULL,?,NOW(),?,'pending')`,[reservation_number,data.book_id,userId,queuePosition,expiration]);
      reservationId=result.insertId;await connection.commit();
    }catch(e){await connection.rollback();throw e}finally{connection.release()}
    return this.findById(reservationId);
  },
  async updateStatus(id, status, data, userId) {
    const connection=await db.getConnection();
    try{
      await connection.beginTransaction();
      const [rows]=await connection.query(`SELECT * FROM reservations WHERE reservation_id=? FOR UPDATE`,[id]);
      const reservation=rows[0];if(!reservation)throw Object.assign(new Error('Reservation not found'),{status:404});
      if(reservation.status!=='pending')throw Object.assign(new Error('Only pending reservations can be reviewed'),{status:409});
      if(status==='approved'){
        const [[first]]=await connection.query(`SELECT reservation_id FROM reservations WHERE book_id=? AND status='pending' ORDER BY queue_position,reservation_date LIMIT 1 FOR UPDATE`,[reservation.book_id]);
        if(Number(first.reservation_id)!==Number(id))throw Object.assign(new Error('Review reservations in queue order'),{status:409});
        const [copies]=await connection.query(`SELECT copy_id FROM book_copies WHERE book_id=? AND status='available' ORDER BY copy_code LIMIT 1 FOR UPDATE`,[reservation.book_id]);
        if(!copies.length)throw Object.assign(new Error('No physical copy is currently available'),{status:409});
        const copyId=copies[0].copy_id;
        await connection.query(`UPDATE book_copies SET status='reserved' WHERE copy_id=?`,[copyId]);
        await connection.query(`UPDATE books SET available_copies=GREATEST(available_copies-1,0) WHERE book_id=?`,[reservation.book_id]);
        await connection.query(`UPDATE reservations SET status='approved',copy_id=?,approved_by=?,approved_at=NOW(),notification_sent=1 WHERE reservation_id=?`,[copyId,userId,id]);
      }else if(status==='rejected'){
        await connection.query(`UPDATE reservations SET status='rejected',approved_by=?,approved_at=NOW(),notes=? WHERE reservation_id=?`,[userId,data.notes||null,id]);
      }else if(status==='expired'){
        await connection.query(`UPDATE reservations SET status='expired' WHERE reservation_id=?`,[id]);
      }else throw Object.assign(new Error('Invalid reservation state'),{status:400});
      await connection.commit();
    }catch(e){await connection.rollback();throw e}finally{connection.release()}
    return this.findById(id);
  },
  async remove(id) {
    const [result] = await db.query(`UPDATE reservations SET status='cancelled', cancelled_at=NOW() WHERE reservation_id = ? AND status='pending'`, [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Reservation;
