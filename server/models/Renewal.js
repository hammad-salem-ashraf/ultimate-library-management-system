const db = require('../config/db');

const Renewal = {
  async findAll({ page = 1, limit = 20, user_id = '' } = {}) {
    const safePage=Math.max(1,Number.parseInt(page,10)||1),safeLimit=Math.min(100,Math.max(1,Number.parseInt(limit,10)||20)),offset=(safePage-1)*safeLimit;
    let sql =
      `SELECT r.*, bi.borrowing_id, u.username, u.first_name, u.last_name
       FROM renewals r
       JOIN borrowing_items bi ON r.borrowing_item_id = bi.borrowing_item_id
       JOIN borrowings br ON bi.borrowing_id = br.borrowing_id
       JOIN users u ON br.user_id = u.user_id
       WHERE 1=1`;
    const params=[];
    if(user_id){sql+=' AND br.user_id=?';params.push(user_id)}
    sql+=' ORDER BY r.renewal_date DESC LIMIT ? OFFSET ?';params.push(safeLimit,offset);
    const [rows] = await db.query(sql,params);
    return { renewals: rows };
  },
  async create(data, actor) {
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [item] = await connection.query(`SELECT bi.*,br.user_id,br.status AS borrowing_status,bc.book_id FROM borrowing_items bi JOIN borrowings br ON br.borrowing_id=bi.borrowing_id JOIN book_copies bc ON bc.copy_id=bi.copy_id WHERE bi.borrowing_item_id=? FOR UPDATE`, [data.borrowing_item_id]);
      if (item.length === 0) throw new Error('Borrowing item not found');
      const current=item[0];
      const staff=(actor.roles||[]).some(r=>['administrator','librarian'].includes(r));
      if(!staff&&Number(current.user_id)!==Number(actor.user_id))throw Object.assign(new Error('You can only renew your own loans'),{status:403});
      if(current.status!=='issued'||current.borrowing_status!=='active')throw Object.assign(new Error('Only active, unreturned loans can be renewed'),{status:409});
      if(new Date(current.due_date)<new Date())throw Object.assign(new Error('Overdue items cannot be renewed'),{status:409});
      const [[balance]] = await connection.query(`SELECT COALESCE(SUM(amount-paid_amount-waived_amount),0) AS amount FROM fines WHERE user_id=? AND status IN ('outstanding','partially_paid')`,[current.user_id]);
      if(Number(balance.amount)>0)throw Object.assign(new Error('Outstanding fines prevent renewal'),{status:409});
      const [setting]=await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='renewal_limit'`);
      const maximum=Number.parseInt(setting[0]?.setting_value,10)||2;
      // Count existing renewals
      const [count] = await connection.query(`SELECT COUNT(*) AS c FROM renewals WHERE borrowing_item_id = ?`, [data.borrowing_item_id]);
      if(Number(count[0].c)>=maximum)throw Object.assign(new Error('Maximum renewal count reached'),{status:409});
      const [[reservation]] = await connection.query(`SELECT COUNT(*) AS total FROM reservations WHERE book_id=? AND user_id<>? AND status IN ('pending','approved')`,[current.book_id,current.user_id]);
      if(Number(reservation.total)>0)throw Object.assign(new Error('Another member is waiting for this title'),{status:409});
      const [period]=await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='borrowing_period_days'`);
      const extensionDays=Math.max(1,Number.parseInt(data.extension_days,10)||Number.parseInt(period[0]?.setting_value,10)||14);
      const newDueDate = new Date(new Date(current.due_date).getTime() + extensionDays * 86400000);
      const renewalNumber = count[0].c + 1;

      const [result] = await connection.query(
        `INSERT INTO renewals (borrowing_item_id, renewal_number, previous_due_date, new_due_date, processed_by, notes)
         VALUES (?,?,?,?,?,?)`,
        [data.borrowing_item_id, renewalNumber, current.due_date, newDueDate, actor.user_id, data.notes]);
      await connection.query(`UPDATE borrowing_items SET due_date = ? WHERE borrowing_item_id = ?`, [newDueDate, data.borrowing_item_id]);
      await connection.query(`UPDATE borrowings SET due_date=(SELECT MAX(due_date) FROM borrowing_items WHERE borrowing_id=?) WHERE borrowing_id=?`,[current.borrowing_id,current.borrowing_id]);
      await connection.commit();
      return this.findById(result.insertId);
    } catch (e) {
      await connection.rollback();
      throw e;
    } finally { connection.release(); }
  },
  async findById(id) {
    const [rows] = await db.query(`SELECT * FROM renewals WHERE renewal_id = ?`, [id]);
    return rows[0] || null;
  }
};

module.exports = Renewal;
