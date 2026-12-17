const db = require('../config/db');

const reports = {
  inventory: {
    title: 'Library inventory',
    sql: `SELECT b.book_uid,b.isbn,b.title,c.name AS category,bc.copy_code,bc.condition,bc.status,bc.location,bc.shelf_number
          FROM book_copies bc JOIN books b ON b.book_id=bc.book_id LEFT JOIN categories c ON c.category_id=b.category_id
          ORDER BY b.title,bc.copy_code`
  },
  books: {
    title: 'Catalog titles',
    sql: `SELECT b.book_uid,b.isbn,b.title,b.edition,b.publication_year,b.language,b.classification_number,
                 c.name AS category,p.name AS publisher,b.total_copies,b.available_copies,b.status,b.created_at
          FROM books b LEFT JOIN categories c ON c.category_id=b.category_id
          LEFT JOIN publishers p ON p.publisher_id=b.publisher_id ORDER BY b.title`
  },
  borrowings: {
    title: 'Circulation transactions',
    sql: `SELECT br.transaction_number,u.username,u.first_name,u.last_name,br.borrow_date,br.due_date,br.return_date,br.status
          FROM borrowings br JOIN users u ON u.user_id=br.user_id
          WHERE br.borrow_date >= COALESCE(?, '1000-01-01') AND br.borrow_date < DATE_ADD(COALESCE(?, CURDATE()), INTERVAL 1 DAY)
          ORDER BY br.borrow_date DESC`
  },
  fines: {
    title: 'Library fines',
    sql: `SELECT f.fine_id,u.username,f.fine_type,f.amount,f.paid_amount,f.waived_amount,f.status,f.generated_date
          FROM fines f JOIN users u ON u.user_id=f.user_id
          WHERE f.generated_date >= COALESCE(?, '1000-01-01') AND f.generated_date < DATE_ADD(COALESCE(?, CURDATE()), INTERVAL 1 DAY)
          ORDER BY f.generated_date DESC`
  },
  payments: {
    title: 'Verified payments',
    sql: `SELECT p.payment_number,u.username,p.amount,p.currency,p.status,p.payment_date,p.receipt_number
          FROM payments p JOIN users u ON u.user_id=p.user_id
          WHERE p.payment_date >= COALESCE(?, '1000-01-01') AND p.payment_date < DATE_ADD(COALESCE(?, CURDATE()), INTERVAL 1 DAY)
          ORDER BY p.payment_date DESC`
  },
  users: {
    title: 'Library members',
    sql: `SELECT u.username,u.email,u.first_name,u.last_name,u.status,u.is_verified,u.created_at,
          GROUP_CONCAT(DISTINCT r.display_name ORDER BY r.display_name SEPARATOR ', ') AS roles
          FROM users u LEFT JOIN user_roles ur ON ur.user_id=u.user_id LEFT JOIN roles r ON r.role_id=ur.role_id
          WHERE u.created_at >= COALESCE(?, '1000-01-01') AND u.created_at < DATE_ADD(COALESCE(?, CURDATE()), INTERVAL 1 DAY)
          GROUP BY u.user_id ORDER BY u.created_at DESC`
  }
};

exports.getReport = async (name, { from = null, to = null } = {}) => {
  const report = reports[name];
  if (!report) {
    const error = new Error('Unknown report type');
    error.status = 404;
    throw error;
  }
  const params = name === 'inventory' ? [] : [from || null, to || null];
  const [rows] = await db.query(report.sql, params);
  return { name, title: report.title, rows };
};
