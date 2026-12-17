require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const DB_NAME = process.env.DB_NAME || 'ultimate_library';
if (!/^[A-Za-z0-9_]+$/.test(DB_NAME)) throw new Error('DB_NAME may contain only letters, numbers and underscores');

async function splitStatements(sql) {
  const statements = [];
  let current = '';
  let inSingle = false, inDouble = false, inBacktick = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i], next = sql[i + 1];
    if (inSingle) { current += ch; if (ch === "'" && next !== "'") inSingle = false; else if (ch === "'" && next === "'") { current += next; i++; } continue; }
    if (inDouble) { current += ch; if (ch === '"' && next !== '"') inDouble = false; else if (ch === '"' && next === '"') { current += next; i++; } continue; }
    if (inBacktick) { current += ch; if (ch === '`') inBacktick = false; continue; }
    if (ch === "'") { inSingle = true; current += ch; continue; }
    if (ch === '"') { inDouble = true; current += ch; continue; }
    if (ch === '`') { inBacktick = true; current += ch; continue; }
    if (ch === ';') { statements.push(current.trim()); current = ''; continue; }
    current += ch;
  }
  if (current.trim()) statements.push(current.trim());
  return statements.filter(s => s.length > 0);
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });
  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`[Init] Database \`${DB_NAME}\` ensured.`);
    await connection.query(`USE \`${DB_NAME}\``);
    const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    // schema.sql is also usable by hand with its documented default database;
    // the initializer owns database selection when DB_NAME is customized.
    const statements = (await splitStatements(schemaSql)).filter(stmt =>
      !/^CREATE DATABASE\b/i.test(stmt) && !/^USE\s+/i.test(stmt)
    );
    console.log(`[Init] Executing ${statements.length} schema statements...`);
    for (const stmt of statements) await connection.query(stmt);
    console.log('[Init] Schema applied.');
    // Roles
    const roles = [
      ['administrator','Library Administrator','Full system access',1],
      ['librarian','Librarian','Manages books, circulation, reservations',1],
      ['student','Student','Borrow, reserve, access digital resources',1],
      ['staff','Staff Member','Lecturer and other staff privileges',1]
    ];
    for (const r of roles) await connection.query(
      `INSERT INTO roles (name, display_name, description, is_system, is_active) VALUES (?,?,?,?,1) ON DUPLICATE KEY UPDATE display_name=VALUES(display_name), description=VALUES(description)`, r);

    // Permissions
    const perms = [
      ['users:view','users','view','View users'],['users:create','users','create','Create users'],
      ['users:edit','users','edit','Edit users'],['users:delete','users','delete','Delete/archive users'],
      ['users:manage_roles','users','manage_roles','Assign user roles'],
      ['books:view','books','view','View books'],['books:create','books','create','Create books'],
      ['books:edit','books','edit','Edit books'],['books:delete','books','delete','Delete/archive books'],
      ['copies:manage','copies','manage','Manage book copies'],
      ['borrowings:create','borrowings','create','Issue books'],['borrowings:view','borrowings','view','View borrowings'],
      ['renewals:request','renewals','request','Renew eligible loans'],
      ['returns:process','returns','process','Process returns'],
      ['reservations:manage','reservations','manage','Manage reservations'],
      ['reservations:review','reservations','review','Approve, reject and manage reservation queues'],
      ['fines:create','fines','create','Generate and adjust fines'],
      ['fines:view','fines','view','View fines'],['fines:waive','fines','waive','Waive fines'],
      ['payments:record','payments','record','Record payments'],['payments:verify','payments','verify','Verify payments'],
      ['settings:manage','settings','manage','Manage system settings'],
      ['reports:view','reports','view','View reports'],['audit:view','audit','view','View audit logs'],
      ['digital:manage','digital','manage','Manage digital resources'],
      ['digital:view','digital','view','View permitted digital resources'],
      ['acquisition:manage','acquisition','manage','Manage acquisition'],
      ['acquisition:request','acquisition','request','Suggest library materials'],
      ['procurement:approve','procurement','approve','Approve purchase orders'],
      ['assets:manage','assets','manage','Manage library assets'],
      ['notifications:manage','notifications','manage','Manage notifications']
    ];
    for (const p of perms) await connection.query(
      `INSERT INTO permissions (name, resource, action, description) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE description=VALUES(description)`, p);

    const [permRows] = await connection.query(`SELECT permission_id, name FROM permissions`);
    const permMap = {}; for (const pr of permRows) permMap[pr.name] = pr.permission_id;
    const [roleRows] = await connection.query(`SELECT role_id, name FROM roles`);
    const roleMap = {}; for (const rr of roleRows) roleMap[rr.name] = rr.role_id;


    const rolePerms = {
      administrator: Object.keys(permMap),
      librarian: ['books:view','books:create','books:edit','copies:manage','borrowings:create','borrowings:view','renewals:request','returns:process','reservations:manage','reservations:review','fines:view','fines:create','payments:record','payments:verify','users:view','users:create','users:edit','digital:view','digital:manage','acquisition:manage','assets:manage','reports:view','notifications:manage'],
      student: ['books:view','borrowings:view','renewals:request','reservations:manage','fines:view','payments:record','digital:view','acquisition:request'],
      staff: ['books:view','borrowings:view','renewals:request','reservations:manage','fines:view','payments:record','digital:view','acquisition:request']
    };
    const [[permissionVersion]] = await connection.query(`SELECT setting_value FROM system_settings WHERE setting_key='permissions_seed_version'`);
    const seedDefaults = !permissionVersion || Number(permissionVersion.setting_value) < 2;
    for (const [roleName, pnames] of Object.entries(rolePerms)) {
      if (roleName === 'administrator' || seedDefaults) {
        for (const pn of pnames) if (permMap[pn]) await connection.query(`INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?,?)`, [roleMap[roleName], permMap[pn]]);
      }
    }
    await connection.query(`INSERT INTO system_settings (setting_key,setting_value,setting_type,category,description,is_public) VALUES ('permissions_seed_version','2','integer','security','Built-in role permission baseline version',0) ON DUPLICATE KEY UPDATE setting_value=IF(CAST(setting_value AS UNSIGNED)<2,'2',setting_value)`);

    // Default admin user
    const adminEmail = 'admin@ultimatelibrary.edu';
    const [existing] = await connection.query(`SELECT user_id FROM users WHERE email = ?`, [adminEmail]);
    if (existing.length === 0) {
      const hash = await bcrypt.hash('Admin@123', 12);
      const [res] = await connection.query(`INSERT INTO users (username, email, password_hash, first_name, last_name, status, is_verified) VALUES (?,?,?,?,?,'active',1)`, ['admin', adminEmail, hash, 'System', 'Administrator']);
      await connection.query(`INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES (?,?,NULL)`, [res.insertId, roleMap.administrator]);
      console.log('[Init] Default admin: admin@ultimatelibrary.edu / Admin@123');
    }

    // System settings
    const settings = [
      ['library_name','Ultimate Enterprise Library','string','general','Library name',1],
      ['library_contact_email','admin@ultimatelibrary.edu','string','general','Contact email',1],
      ['borrowing_period_days','14','integer','circulation','Borrowing period (days)',0],
      ['max_borrow_limit','5','integer','circulation','Max borrow limit',0],
      ['renewal_limit','2','integer','circulation','Max renewals',0],
      ['overdue_fine_per_day','1.00','decimal','financial','Overdue fine per day',0],
      ['fine_currency','USD','string','financial','Fine currency',0]
      ,['maintenance_mode','false','boolean','system','Temporarily restrict system access to administrators',0]
      ,['maintenance_message','The library system is temporarily undergoing maintenance.','string','system','Message shown while maintenance mode is enabled',0]
    ];
    for (const s of settings) await connection.query(
      `INSERT IGNORE INTO system_settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES (?,?,?,?,?,?)`, s);

    console.log('[Init] Database initialization complete.');
  } finally {
    await connection.end();
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error('[Init] Failed:', err.message); process.exit(1); });
