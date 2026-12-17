const Book = require('../models/Book');
const Copy = require('../models/Copy');
const Audit = require('./auditService');
const crypto = require('crypto');

const BookService = {
  async list(filters, user) {
    return Book.findAll(filters);
  },
  async get(id, user) {
    const book = await Book.findById(id);
    if (!book) throw new Error('Book not found');
    await Audit.log(user.user_id, 'BOOK_VIEW', 'books', id, null, book, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return book;
  },
  async create(data, user) {
    if (!data.book_uid) data.book_uid = `BK-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const isbn=data.isbn?.trim()||null;
    data.isbn=isbn;
    const existing = isbn ? await this.findByISBN(isbn) : null;
    const authorName=data.author;
    if (existing) throw Object.assign(new Error('A book with this ISBN already exists'),{status:409});
    if(await this.findDuplicateTitle(data.title,data.publication_year,authorName))throw Object.assign(new Error('A matching title, year and author already exists'),{status:409});
    const bookData={...data};delete bookData.author;
    for(const key of Object.keys(bookData))if(bookData[key]==='')bookData[key]=null;
    const book = await Book.create(bookData, user.user_id);
    if(authorName?.trim()){
      const names=authorName.trim().split(/\s+/);
      await Book.addAuthor(book.book_id,{first_name:names.shift(),last_name:names.join(' ')});
    }
    await Audit.log(user.user_id, 'BOOK_CREATE', 'books', book.book_id, null, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return book;
  },
  async findByISBN(isbn) {
    const [rows] = await require('../config/db').query(`SELECT * FROM books WHERE isbn = ?`, [isbn]);
    return rows[0] || null;
  },
  async findDuplicateTitle(title,year,author){const db=require('../config/db');const normalized=String(title||'').trim();if(!normalized)return null;const names=String(author||'').trim().split(/\s+/).filter(Boolean);let sql=`SELECT b.book_id FROM books b WHERE LOWER(TRIM(b.title))=LOWER(?) AND (b.publication_year <=> ?)`,params=[normalized,year||null];if(names.length){sql+=` AND EXISTS (SELECT 1 FROM book_authors ba JOIN authors a ON a.author_id=ba.author_id WHERE ba.book_id=b.book_id AND LOWER(a.first_name)=LOWER(?) AND LOWER(a.last_name)=LOWER(?))`;params.push(names.shift(),names.join(' '))}sql+=' LIMIT 1';const [rows]=await db.query(sql,params);return rows[0]||null},
  async update(id, data, user) {
    const old = await Book.findById(id);
    if (!old) throw new Error('Book not found');
    const book = await Book.update(id, data);
    await Audit.log(user.user_id, 'BOOK_UPDATE', 'books', id, old, data, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return book;
  },
  async remove(id, user) {
    const ok = await Book.remove(id);
    if (!ok) throw new Error('Book not found or could not be deleted');
    await Audit.log(user.user_id, 'BOOK_DELETE', 'books', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return { success: true };
  },
  async archive(id, user) {
    const book = await Book.archive(id);
    await Audit.log(user.user_id, 'BOOK_ARCHIVE', 'books', id, null, null, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return book;
  },
  async setAuthors(bookId, authorIds, user) {
    await Book.setAuthors(bookId, authorIds);
    await Audit.log(user.user_id, 'BOOK_AUTHORS_UPDATE', 'books', bookId, null, { authorIds }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return { success: true };
  },
  async setTags(bookId, tags, user) {
    await Book.setTags(bookId, tags);
    await Audit.log(user.user_id, 'BOOK_TAGS_UPDATE', 'books', bookId, null, { tags }, { ipAddress: user.ipAddress, userAgent: user.userAgent });
    return { success: true };
  },
  async searchSuggestions(q) {
    return Book.searchSuggestions(q);
  }
};

module.exports = BookService;
