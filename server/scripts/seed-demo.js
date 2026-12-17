require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mysql=require('mysql2/promise');
const dbName=process.env.DB_NAME||'ultimate_library';
if(!/^[A-Za-z0-9_]+$/.test(dbName))throw new Error('DB_NAME may contain only letters, numbers and underscores');

async function main(){
  const db=await mysql.createConnection({host:process.env.DB_HOST||'127.0.0.1',port:Number(process.env.DB_PORT)||3306,user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:dbName});
  try{
    const examples=[
      {isbn:'9780132350884',title:'Clean Code',author:'Robert C. Martin',category:'Computer Science',code:'CS'},
      {isbn:'9780262033848',title:'Introduction to Algorithms',author:'Thomas H. Cormen',category:'Computer Science',code:'CS'},
      {isbn:'9780131103627',title:'The C Programming Language',author:'Brian W. Kernighan',category:'Computer Science',code:'CS'}
    ];
    for(const item of examples){
      await db.query(`INSERT INTO categories(name,code,description) VALUES(?,?,?) ON DUPLICATE KEY UPDATE category_id=LAST_INSERT_ID(category_id)`,[item.category,item.code,'Sample catalog category']);
      const [[category]]=await db.query(`SELECT category_id FROM categories WHERE code=?`,[item.code]);
      await db.query(`INSERT INTO books(book_uid,isbn,title,category_id,publication_year,language,description,classification_number) VALUES(?,?,?,?,YEAR(CURDATE()),'English','Demonstration catalog record; replace or remove as needed.','005') ON DUPLICATE KEY UPDATE book_id=LAST_INSERT_ID(book_id)`,[`DEMO-${item.isbn.slice(-6)}`,item.isbn,item.title,category.category_id]);
      const [[book]]=await db.query(`SELECT book_id FROM books WHERE isbn=?`,[item.isbn]);
      const [authors]=await db.query(`SELECT author_id FROM authors WHERE first_name=? AND last_name=? LIMIT 1`,[item.author.split(' ')[0],item.author.split(' ').slice(1).join(' ')]);
      let authorId=authors[0]?.author_id;
      if(!authorId){const [created]=await db.query(`INSERT INTO authors(first_name,last_name) VALUES(?,?)`,[item.author.split(' ')[0],item.author.split(' ').slice(1).join(' ')]);authorId=created.insertId;}
      await db.query(`INSERT IGNORE INTO book_authors(book_id,author_id) VALUES(?,?)`,[book.book_id,authorId]);
      const [[copies]]=await db.query(`SELECT COUNT(*) AS total FROM book_copies WHERE book_id=?`,[book.book_id]);
      if(Number(copies.total)===0){const code=`DEMO-${item.isbn.slice(-6)}-001`;await db.query(`INSERT INTO book_copies(book_id,copy_code,barcode,qr_code_data,condition,status) VALUES(?,?,?,?,'good','available')`,[book.book_id,code,code,`LIB-COPY-${code}`]);}
      await db.query(`UPDATE books SET total_copies=(SELECT COUNT(*) FROM book_copies WHERE book_id=?),available_copies=(SELECT COUNT(*) FROM book_copies WHERE book_id=? AND status='available') WHERE book_id=?`,[book.book_id,book.book_id,book.book_id]);
    }
    console.log('Demo catalog records are ready.');
  }finally{await db.end()}
}
main().catch(error=>{console.error('[Demo seed failed]',error.message);process.exitCode=1});
