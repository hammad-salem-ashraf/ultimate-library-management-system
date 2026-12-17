const db = require('../config/db');
const {pagination}=require('../utils/libraryPolicy');

const Book = {
  async findAll({ page = 1, limit = 20, search = '', category = '', status = '', available = '', author='',publisher='',subject='',edition='',year='',language='',tag='',sort='newest',order='desc' } = {}) {
    const paging=pagination(page,limit,100);
    let query = `
      SELECT b.*, c.name AS category_name, p.name AS publisher_name,
             (SELECT COUNT(*) FROM book_copies bc WHERE bc.book_id = b.book_id AND bc.status = 'available') AS available_count
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.category_id
      LEFT JOIN publishers p ON b.publisher_id = p.publisher_id
      WHERE 1=1
    `;
    const params = [];
    if (search) {
      query += ` AND (b.title LIKE ? OR b.isbn LIKE ? OR b.classification_number LIKE ? OR b.book_uid LIKE ? OR EXISTS(SELECT 1 FROM book_authors ba JOIN authors a ON a.author_id=ba.author_id WHERE ba.book_id=b.book_id AND CONCAT_WS(' ',a.first_name,a.last_name) LIKE ?) OR p.name LIKE ? OR c.name LIKE ? OR EXISTS(SELECT 1 FROM book_tags bt WHERE bt.book_id=b.book_id AND bt.tag LIKE ?))`;
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like, like, like);
    }
    if (category) { query += /^\d+$/.test(String(category))?` AND b.category_id = ?`:` AND c.name LIKE ?`; params.push(/^\d+$/.test(String(category))?category:`%${category}%`); }
    if(author){query+=` AND EXISTS(SELECT 1 FROM book_authors ba JOIN authors a ON a.author_id=ba.author_id WHERE ba.book_id=b.book_id AND CONCAT_WS(' ',a.first_name,a.last_name) LIKE ?)`;params.push(`%${author}%`)}
    if(publisher){query+=/^\d+$/.test(String(publisher))?` AND b.publisher_id=?`:` AND p.name LIKE ?`;params.push(/^\d+$/.test(String(publisher))?publisher:`%${publisher}%`)}
    if(subject){query+=` AND EXISTS(SELECT 1 FROM subjects s WHERE s.subject_id=b.subject_id AND s.name LIKE ?)`;params.push(`%${subject}%`)}
    if(edition){query+=` AND b.edition LIKE ?`;params.push(`%${edition}%`)}
    if(year){query+=` AND b.publication_year=?`;params.push(year)}
    if(language){query+=` AND b.language LIKE ?`;params.push(`%${language}%`)}
    if(tag){query+=` AND EXISTS(SELECT 1 FROM book_tags bt WHERE bt.book_id=b.book_id AND bt.tag LIKE ?)`;params.push(`%${tag}%`)}
    if (status) { query += ` AND b.status = ?`; params.push(status); }
    if (available === 'true') { query += ` AND EXISTS(SELECT 1 FROM book_copies bca WHERE bca.book_id=b.book_id AND bca.status='available')`; }
    const [countRows]=await db.query(`SELECT COUNT(*) AS total FROM books b LEFT JOIN categories c ON b.category_id=c.category_id LEFT JOIN publishers p ON b.publisher_id=p.publisher_id WHERE 1=1 ${query.split('WHERE 1=1')[1]||''}` ,params);
    const sortColumns={newest:'b.created_at',title:'b.title',year:'b.publication_year',category:'c.name'};const sortColumn=sortColumns[sort]||sortColumns.newest;const direction=String(order).toLowerCase()==='asc'?'ASC':'DESC';
    query += ` ORDER BY ${sortColumn} ${direction} LIMIT ? OFFSET ?`;
    params.push(paging.limit, paging.offset);
    const [rows] = await db.query(query, params);
    return { books: rows,page:paging.page,limit:paging.limit,total:Number(countRows[0]?.total||0),totalPages:Math.ceil(Number(countRows[0]?.total||0)/paging.limit) };
  },
  async findById(id) {
    const [rows] = await db.query(
      `SELECT b.*, c.name AS category_name, p.name AS publisher_name
       FROM books b LEFT JOIN categories c ON b.category_id=c.category_id LEFT JOIN publishers p ON b.publisher_id=p.publisher_id
       WHERE b.book_id = ?`, [id]);
    if (rows.length === 0) return null;
    const book = rows[0];
    book.authors = await this.getAuthors(book.book_id);
    book.tags = await this.getTags(book.book_id);
    book.copies = await this.getCopies(book.book_id);
    return book;
  },
  async getAuthors(bookId) {
    const [rows] = await db.query(
      `SELECT a.author_id, a.first_name, a.last_name, ba.author_order, ba.is_primary
       FROM book_authors ba JOIN authors a ON ba.author_id=a.author_id
       WHERE ba.book_id = ? ORDER BY ba.author_order`, [bookId]);
    return rows;
  },
  async getTags(bookId) {
    const [rows] = await db.query(`SELECT tag FROM book_tags WHERE book_id = ?`, [bookId]);
    return rows.map(r => r.tag);
  },
  async getCopies(bookId) {
    const [rows] = await db.query(`SELECT * FROM book_copies WHERE book_id = ? ORDER BY copy_code`, [bookId]);
    return rows;
  },
  async create(data, registeredBy) {
    const [result] = await db.query(
      `INSERT INTO books (book_uid, isbn, title, subtitle, publisher_id, category_id, subcategory_id, subject_id, edition, publication_year, language, number_of_pages, description, acquisition_source, acquisition_cost, purchase_date, classification_number, total_copies, available_copies, status, registered_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [data.book_uid, data.isbn, data.title, data.subtitle, data.publisher_id, data.category_id, data.subcategory_id, data.subject_id, data.edition, data.publication_year, data.language, data.number_of_pages, data.description, data.acquisition_source, data.acquisition_cost, data.purchase_date, data.classification_number, data.total_copies || 0, data.available_copies || 0, data.status || 'active', registeredBy]);
    return this.findById(result.insertId);
  },
  async update(id, data) {
    const fields = [], values = [];
    const allowed = ['isbn','title','subtitle','publisher_id','category_id','subcategory_id','subject_id','edition','publication_year','language','number_of_pages','description','acquisition_source','acquisition_cost','purchase_date','classification_number','total_copies','available_copies','status'];
    for (const key of allowed) {
      if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
    }
    if (fields.length === 0) return this.findById(id);
    values.push(id);
    await db.query(`UPDATE books SET ${fields.join(', ')} WHERE book_id = ?`, values);
    return this.findById(id);
  },
  async remove(id) {
    const [result] = await db.query(`DELETE FROM books WHERE book_id = ?`, [id]);
    return result.affectedRows > 0;
  },
  async archive(id) {
    await db.query(`UPDATE books SET status = 'archived' WHERE book_id = ?`, [id]);
    return this.findById(id);
  },
  async setAuthors(bookId, authorIds) {
    await db.query(`DELETE FROM book_authors WHERE book_id = ?`, [bookId]);
    if (authorIds && authorIds.length) {
      const values = authorIds.map((aid, idx) => [bookId, aid, idx + 1, idx === 0 ? 1 : 0]);
      await db.query(`INSERT INTO book_authors (book_id, author_id, author_order, is_primary) VALUES ?`, [values]);
    }
  },
  async addAuthor(bookId, author) {
    const connection=await db.getConnection();
    try {
      await connection.beginTransaction();
      const [exists]=await connection.query(`SELECT book_id FROM books WHERE book_id=? FOR UPDATE`,[bookId]);
      if(!exists.length)throw Object.assign(new Error('Book not found'),{status:404});
      const [authorResult]=await connection.query(`INSERT INTO authors (first_name,last_name) VALUES (?,?)`,[author.first_name,author.last_name||'']);
      const [count]=await connection.query(`SELECT COUNT(*) AS total FROM book_authors WHERE book_id=?`,[bookId]);
      await connection.query(`INSERT INTO book_authors (book_id,author_id,author_order,is_primary) VALUES (?,?,?,?)`,[bookId,authorResult.insertId,count[0].total+1,count[0].total===0?1:0]);
      await connection.commit();
      return authorResult.insertId;
    } catch(error){await connection.rollback();throw error} finally {connection.release()}
  },
  async setTags(bookId, tags) {
    await db.query(`DELETE FROM book_tags WHERE book_id = ?`, [bookId]);
    if (tags && tags.length) {
      const values = tags.map(t => [bookId, t]);
      await db.query(`INSERT INTO book_tags (book_id, tag) VALUES ?`, [values]);
    }
  },
  async searchSuggestions(q, limit = 10) {
    const [rows] = await db.query(
      `SELECT book_uid, isbn, title, classification_number FROM books WHERE status='active' AND (title LIKE ? OR isbn LIKE ? OR classification_number LIKE ?) LIMIT ?`,
      [`%${q}%`, `%${q}%`, `%${q}%`, parseInt(limit)]);
    return rows;
  }
};

module.exports = Book;
