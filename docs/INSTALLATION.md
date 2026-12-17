# Installation and operations

## Requirements

- Node.js 20 or newer
- MySQL 8.0 or newer with InnoDB and JSON support
- SMTP service for production verification and recovery mail

## Local Windows setup

From the repository root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` to configure MySQL. Use a dedicated database user rather than the MySQL root account for normal operation. Set `SESSION_SECRET` to a new random value and set `APP_URL` to the address users will visit.

Initialize and start:

```powershell
npm run init-db
npm start
```

Open `http://localhost:5000`. The first initialization creates `admin@ultimatelibrary.edu` with username `admin` and the temporary password `Admin@123`. Change the password immediately. The initializer never drops the database, but it is not a column migration tool; make a verified backup before updating an existing schema.

## MySQL provisioning

The initializer creates the database named by `DB_NAME`; give its application user `CREATE`, `ALTER`, `INDEX`, `SELECT`, `INSERT`, `UPDATE`, and `DELETE` privileges. It applies `database/schema.sql` inside that configured database. The application stores web sessions in `express_sessions` in the same database.

For a disposable development installation, add a small sample catalog after initialization with `npm run seed-demo`. This inserts three book records and one physical copy for each. It is safe to rerun and is not needed in production.

## Production settings

- Set `NODE_ENV=production` and a unique secret in `SESSION_SECRET`.
- Use HTTPS so secure session cookies are enabled.
- Set `APP_URL` to the exact HTTPS origin.
- Configure SMTP and verify delivery of registration and recovery messages.
- Keep `storage/uploads` outside source control, restrict filesystem access, and back it up. Digital files are served through permission-checked download endpoints and are not placed under the public web root.
- Optional scheduled backups use `mysqldump`. Set `DB_BACKUP_ENABLED=true`, install `mysqldump` or configure `MYSQLDUMP_PATH`, and choose the backup directory, interval and retention in `.env`. Run an immediate snapshot with `npm run backup-db`. Keep backups on protected storage and verify restores.
- Put the app behind a trusted reverse proxy only when `trust proxy` is configured for that topology.
- Use MySQL backups and test restoration before relying on them.

## Troubleshooting

- `Unknown column 'data'` or an `expires` type error: the Express session table must be `express_sessions`; run `node fix-session.js` once or restart the app so the store creates it.
- Database connection errors: verify `.env` values and that MySQL is accepting connections.
- Verification/reset mail does not arrive: configure SMTP values; with no SMTP account, development mode prints the message link to the server console.
- A route returns 403: check the role’s current permission assignments in Administrator → Settings → Role permissions.
