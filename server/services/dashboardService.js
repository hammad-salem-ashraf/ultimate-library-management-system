const db = require('../config/db');

const DashboardService = {
  async recommendations(user) {
    const [rows] = await db.query(
      `SELECT b.book_id,b.title,b.isbn,b.publication_year,c.name AS category_name,
              COUNT(DISTINCT bi.borrowing_item_id) AS related_loans
       FROM books b LEFT JOIN categories c ON c.category_id=b.category_id
       LEFT JOIN borrowing_items bi ON bi.copy_id IN (SELECT bc.copy_id FROM book_copies bc WHERE bc.book_id=b.book_id)
       LEFT JOIN borrowings br ON br.borrowing_id=bi.borrowing_id
       WHERE b.status='active'
         AND (b.category_id IN (
           SELECT preferred.category_id FROM (
             SELECT bx.category_id,COUNT(*) AS total FROM borrowing_items bix
             JOIN book_copies bcx ON bcx.copy_id=bix.copy_id JOIN books bx ON bx.book_id=bcx.book_id
             JOIN borrowings brx ON brx.borrowing_id=bix.borrowing_id
             WHERE brx.user_id=? AND bx.category_id IS NOT NULL GROUP BY bx.category_id ORDER BY total DESC LIMIT 3
           ) preferred
         ) OR NOT EXISTS (SELECT 1 FROM borrowing_items bni JOIN book_copies bnci ON bnci.copy_id=bni.copy_id
           JOIN books bnx ON bnx.book_id=bnci.book_id JOIN borrowings bnr ON bnr.borrowing_id=bni.borrowing_id
           WHERE bnr.user_id=? AND bnx.category_id IS NOT NULL))
         AND NOT EXISTS (SELECT 1 FROM borrowing_items mine JOIN book_copies mc ON mc.copy_id=mine.copy_id
           JOIN borrowings mb ON mb.borrowing_id=mine.borrowing_id WHERE mb.user_id=? AND mc.book_id=b.book_id)
       GROUP BY b.book_id,c.name ORDER BY related_loans DESC,b.created_at DESC LIMIT 6`,
      [user.user_id,user.user_id,user.user_id]);
    return rows;
  },
  async get(user) {
    const id = user.user_id;
    const privileged = (user.roles || []).some((role) => ['administrator', 'librarian'].includes(role));
    if (!privileged) {
      const [[borrowed]] = await db.query(
        `SELECT COUNT(*) AS current_borrowings,
                SUM(CASE WHEN br.due_date < NOW() THEN 1 ELSE 0 END) AS overdue,
                SUM(CASE WHEN br.due_date >= NOW() AND br.due_date < DATE_ADD(NOW(), INTERVAL 3 DAY) THEN 1 ELSE 0 END) AS due_soon
         FROM borrowings br WHERE br.user_id = ? AND br.status IN ('active','overdue')`, [id]);
      const [[reservations]] = await db.query(
        `SELECT COUNT(*) AS active_reservations FROM reservations WHERE user_id = ? AND status IN ('pending','approved')`, [id]);
      const [[fines]] = await db.query(
        `SELECT COALESCE(SUM(amount - paid_amount - waived_amount),0) AS outstanding_fines
         FROM fines WHERE user_id = ? AND status IN ('outstanding','partially_paid')`, [id]);
      const [current] = await db.query(
        `SELECT br.borrowing_id, br.transaction_number, br.due_date, br.status,
                b.title, bc.copy_code
         FROM borrowings br JOIN borrowing_items bi ON bi.borrowing_id = br.borrowing_id
         JOIN book_copies bc ON bc.copy_id = bi.copy_id JOIN books b ON b.book_id = bc.book_id
         WHERE br.user_id = ? AND bi.status IN ('issued','overdue') ORDER BY br.due_date LIMIT 8`, [id]);
      const [notices] = await db.query(
        `SELECT announcement_id, title, content, priority, starts_at, expires_at
         FROM announcements WHERE is_active = 1 AND starts_at <= NOW()
           AND (expires_at IS NULL OR expires_at > NOW())
           AND (target_roles IS NULL OR JSON_CONTAINS(target_roles, JSON_QUOTE(?)))
         ORDER BY FIELD(priority,'urgent','high','normal','low'), starts_at DESC LIMIT 5`, [user.role_name]);
      const [recent] = await db.query(
        `SELECT notification_id, title, message, type, is_read, sent_at
         FROM notifications WHERE user_id = ? ORDER BY sent_at DESC LIMIT 8`, [id]);
      return { scope: 'personal', metrics: { ...borrowed, ...reservations, ...fines }, current, announcements: notices, notifications: recent };
    }

    const [[users]] = await db.query(
      `SELECT COUNT(*) AS total_users,
        SUM(r.name='student') AS students, SUM(r.name='staff') AS staff,
        SUM(r.name='librarian') AS librarians, SUM(r.name='administrator') AS administrators
       FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.user_id LEFT JOIN roles r ON r.role_id=ur.role_id
       WHERE u.status <> 'archived'`);
    const [[catalog]] = await db.query(
      `SELECT (SELECT COUNT(*) FROM books WHERE status='active') AS total_books,
        COUNT(*) AS total_copies,
        SUM(bc.status='available') AS available_copies,
        SUM(bc.status='borrowed') AS borrowed_copies,
        SUM(bc.status='reserved') AS reserved_copies,
        SUM(bc.status='lost') AS lost_copies,
        SUM(bc.status='damaged') AS damaged_copies FROM book_copies bc`);
    const [[circulation]] = await db.query(
      `SELECT COUNT(*) AS total_transactions,
        SUM(status IN ('active','overdue')) AS open_transactions,
        SUM(status='overdue' OR (status='active' AND due_date < NOW())) AS overdue_transactions
       FROM borrowings`);
    const [[finance]] = await db.query(
      `SELECT COALESCE(SUM(CASE WHEN status IN ('outstanding','partially_paid') THEN amount-paid_amount-waived_amount ELSE 0 END),0) AS outstanding_fines,
        COALESCE((SELECT SUM(amount) FROM payments WHERE status='verified'),0) AS verified_payments
       FROM fines`);
    const [monthly] = await db.query(
      `SELECT DATE_FORMAT(borrow_date,'%Y-%m') AS month, COUNT(*) AS transactions
       FROM borrowings WHERE borrow_date >= DATE_SUB(CURDATE(), INTERVAL 11 MONTH)
       GROUP BY DATE_FORMAT(borrow_date,'%Y-%m') ORDER BY month`);
    const [popular] = await db.query(
      `SELECT b.book_id, b.title, COUNT(*) AS borrow_count FROM borrowing_items bi
       JOIN book_copies bc ON bc.copy_id=bi.copy_id JOIN books b ON b.book_id=bc.book_id
       GROUP BY b.book_id,b.title ORDER BY borrow_count DESC LIMIT 5`);
    const [recentActivity] = await db.query(
      `SELECT a.audit_id,a.action,a.entity_type,a.entity_id,a.created_at,u.username
       FROM audit_logs a LEFT JOIN users u ON u.user_id=a.user_id ORDER BY a.created_at DESC LIMIT 10`);
    const [[overdueItems]] = await db.query(
      `SELECT COUNT(*) AS count FROM borrowing_items WHERE status IN ('issued','overdue') AND due_date < NOW()`);
    const [[reservations]] = await db.query(`SELECT COUNT(*) AS count FROM reservations WHERE status IN ('pending','approved')`);
    return { scope: 'library', metrics: { ...users, ...catalog, ...circulation, ...finance,
      overdue_items: overdueItems.count, active_reservations: reservations.count }, monthly, popular, recentActivity };
  }
};

module.exports = DashboardService;
