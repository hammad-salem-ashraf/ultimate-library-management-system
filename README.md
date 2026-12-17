# Ultimate Enterprise Library

An institutional library management application built with Node.js, Express, EJS templating, JavaScript, MySQL, and Sequelize ORM. The backend uses modular routes, controllers, services, middleware, and Sequelize/SQL models. The browser client uses responsive EJS views with Bootstrap 5 UI foundations, Bootstrap Icons, and Chart.js analytics.

## Start here

1. Install Node.js 20 or newer and MySQL 8.0 or newer.
2. Run `npm ci`.
3. Copy `.env.example` to `.env` and set the database connection, a unique `SESSION_SECRET`, the public `APP_URL`, and mail settings.
4. Create the database user and grant it access to the database named by `DB_NAME`.
5. Run `npm run init-db`.
6. Run `npm start` and open `http://localhost:5000`.

The initializer creates missing tables and seed data without dropping the database. It is suitable for a new installation. `CREATE TABLE IF NOT EXISTS` does not alter columns in an older installation; back up the database and use a deliberate schema migration before upgrading an existing deployment.

To add a small, repeatable catalog example after initialization, run `npm run seed-demo`. It creates three sample titles and one copy of each, and is safe to rerun.

The initial administrator is created if it does not already exist:

- Username: `admin`
- Email: `admin@ultimatelibrary.edu`
- Password: `Admin@123`

Change the initial password after first sign in. Change the default email address in `server/scripts/init-db.js` before production provisioning. Never deploy with the example session secret.

## Configuration

See [.env.example](.env.example). Important values:

| Variable | Purpose |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `SESSION_SECRET` | Cookie session signing key; required in production |
| `APP_URL` | Canonical application URL and allowed browser origin |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS` | Verification and password reset email |
| `UPLOAD_DIR`, `MAX_FILE_SIZE` | Digital resource upload storage and limit |

Without SMTP credentials, mail is logged to the development console. Configure a real SMTP account before enabling production registration and password recovery.

Optional automatic database snapshots use `mysqldump`. Set `DB_BACKUP_ENABLED=true` and configure `DB_BACKUP_DIR`, `DB_BACKUP_INTERVAL_HOURS`, and `DB_BACKUP_RETENTION_DAYS`; `npm run backup-db` creates a snapshot immediately.

## Main workflows

- Register and verify a student account, sign in, browse books, reserve a title, view loans, renew eligible loans, submit fine payments and see notifications.
- Members see category based title recommendations; librarians can scan a copy barcode into the checkout form and inspect QR labels and copy condition history.
- Librarians manage catalog copies, circulation, returns, reservations, fines, resource uploads, acquisition requests, procurement, equipment and facilities.
- Administrators manage users, permissions, settings, reports, announcements and purchase order approval.
- Administrators configure academic years and can enable maintenance mode from system settings. Frequently asked questions are maintained in the support workspace.
- Copy issue, return, renewal, payment verification, purchase receipt and room booking operations use MySQL transactions or row locks for consistency.
- Session records are stored in `express_sessions`. `user_sessions` remains the separate relational session metadata table.

## API overview

All JSON endpoints are under `/api` and use the login session cookie.

| Area | Prefix |
| --- | --- |
| Authentication and profile | `/api/auth` |
| Role dashboards | `/api/dashboard` |
| People and roles | `/api/users`, `/api/roles` |
| Books and copies | `/api/books` |
| Catalog categories, publishers and authors | `/api/catalog-data` |
| Loans, returns, renewals and reservations | `/api/borrowings`, `/api/returns`, `/api/renewals`, `/api/reservations` |
| Fines and payments | `/api/fines`, `/api/payments` |
| Digital documents | `/api/digital-resources` |
| Acquisitions and procurement | `/api/acquisitions`, `/api/procurement` |
| Assets, rooms and visits | `/api/assets`, `/api/facilities` |
| Feedback, complaints and announcements | `/api/community` |
| Notifications and settings | `/api/notifications`, `/api/settings` |
| PDF/Excel reports | `/api/reports/:name.pdf`, `/api/reports/:name.xlsx` |

Use `GET /api/health` to check the HTTP process. `GET /api/dashboard` returns role-scoped live metrics.

## Development and quality checks

- `npm run dev` starts nodemon.
- `npm test` runs the Node.js unit test suite.
- `npm run init-db` initializes schema and seed roles/permissions.

See [docs/INSTALLATION.md](docs/INSTALLATION.md), [docs/USER_GUIDE.md](docs/USER_GUIDE.md), and [docs/TESTING.md](docs/TESTING.md).

## Repository layout

```text
database/schema.sql         MySQL schema
server/config/              Database (MySQL2 + Sequelize) and application configuration
server/routes/              API and EJS web route modules
server/controllers/         Request and response handling
server/services/            Business workflows
server/models/              Sequelize ORM models, associations, and SQL persistence layer
server/middleware/          Authentication, RBAC, validation, view locals, uploads and security
server/views/               EJS templates, layouts/partials, and error views (Bootstrap 5)
server/scripts/             Database initialization
public/assets/              Client scripts, styles, and theme support
test/                       Automated unit and integration tests
docs/                       Installation, testing and user guide
```
