require('dotenv').config();

// Create the dedicated table used by express-mysql-session. Application-level
// session metadata remains in `user_sessions` with its own relational schema.
const mysql = require('mysql2/promise');

(async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ultimate_library'
  });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS express_sessions (
        session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
        expires INT UNSIGNED NOT NULL,
        data MEDIUMTEXT COLLATE utf8mb4_bin,
        PRIMARY KEY (session_id)
      ) ENGINE=InnoDB
    `);
    console.log('[Session] express_sessions is ready.');
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error('[Session] Setup failed:', error.message);
  process.exitCode = 1;
});
