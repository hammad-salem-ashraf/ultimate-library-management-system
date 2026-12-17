# Credentials & Access Guide

This document describes the default seeded credentials, role provisioning workflow, workspace endpoints, and environment credential variables for the **Ultimate Enterprise Library Management System**.

---

## 1. Default Administrator Account

Running the database initializer creates the initial **Library Administrator** account (if `admin@ultimatelibrary.edu` does not already exist):

```powershell
npm run init-db
```

| Field | Value |
| --- | --- |
| **Role** | `administrator` (Library Administrator) |
| **Username** | `admin` |
| **Email** | `admin@ultimatelibrary.edu` |
| **Password** | `Admin@123` |
| **Sign-in URL** | `http://localhost:5000/login` |

> **Security notice:** Change this default password immediately after first sign-in from **My account → Change password** (`POST /api/auth/change-password`), and update the default administrator email in [server/scripts/init-db.js](server/scripts/init-db.js) before provisioning a production environment.

> **Note on `npm run seed-demo`:** [server/scripts/seed-demo.js](server/scripts/seed-demo.js) seeds sample catalog categories, authors, books, and physical copies only—it does not create additional user accounts.

---

## 2. Creating Accounts for Other Roles

The system supports four primary roles configured in [server/scripts/init-db.js](server/scripts/init-db.js):

1. **Administrator (`administrator`)** — Full system administration, settings, role permissions, user management, procurement approval, audit logs, and reporting.
2. **Librarian (`librarian`)** — Catalog, physical copies, QR/barcode circulation, returns, reservation review, fine recording, payment verification, digital uploads, equipment, and facilities.
3. **Student (`student`)** — Catalog search, borrowing requests/history, renewals, reservations, fine payments, digital resources, acquisition suggestions, and study spaces.
4. **Staff Member (`staff`)** — Dedicated staff/lecturer portal for catalog discovery, borrowing, renewals, reservations, academic digital resources, and material recommendations.

### Self-Registration (Students)
- Navigate to `http://localhost:5000/register` (`POST /api/auth/register`).
- Public self-registration always assigns the `student` role only and sets the account status to `pending`.
- The user must open the email verification link (`/verify-email?token=...`) before signing in.
- In development mode without SMTP credentials configured, the verification and password-reset URLs are printed directly to the server console.

### Privileged & Institutional Accounts (Librarian, Staff, Administrator)
- Sign in as `admin`, open **Users & Roles** in the workspace, and register users (`POST /api/users`) or import them in bulk via CSV/XLSX (`POST /api/users/import`).
- Activate newly created accounts via **Set status → Activate** (`PATCH /api/users/:id/activate`).
- Assign or update roles via **Assign** (`POST /api/users/:id/role`).

---

## 3. Role Workspace Routes

After signing in at `/login`, users are redirected to `/dashboard` (which automatically resolves their primary role workspace):

| Role | Workspace Route |
| --- | --- |
| Primary Role (auto-resolved) | `/dashboard` |
| Library Administrator | `/administrator/dashboard` (or `/admin/dashboard`) |
| Librarian | `/librarian/dashboard` |
| Student | `/student/dashboard` |
| Staff Member | `/staff/dashboard` |

---

## 4. Environment & Service Credentials (`.env`)

Copy [`.env.example`](.env.example) to `.env` and configure the following credential and security variables before running the application:

| Variable | Example / Default | Purpose |
| --- | --- | --- |
| `DB_HOST` | `127.0.0.1` | MySQL server hostname (used by `mysql2` and Sequelize) |
| `DB_PORT` | `3306` | MySQL server port |
| `DB_USER` | `root` | MySQL username (use a dedicated least-privilege user in production) |
| `DB_PASSWORD` | *(empty in dev)* | MySQL password |
| `DB_NAME` | `ultimate_library` | MySQL database name |
| `SESSION_SECRET` | *(random 64-char string)* | Cookie signing key for `express-session` (required non-default in production) |
| `MAIL_HOST` | `smtp.mailtrap.io` | SMTP server host for Nodemailer |
| `MAIL_PORT` | `2525` | SMTP server port |
| `MAIL_USER` | *(empty in dev)* | SMTP authentication username |
| `MAIL_PASS` | *(empty in dev)* | SMTP authentication password |
| `MAIL_FROM` | `noreply@ultimatelibrary.edu` | Sender email address |
| `BCRYPT_SALT_ROUNDS` | `12` | Password hashing cost factor (`bcryptjs`) |
| `SESSION_MAX_AGE` | `86400000` | Session cookie lifetime in milliseconds (24 hours) |

---

## 5. Authentication & Lockout Controls

Implemented in [server/services/authService.js](server/services/authService.js) and [server/routes/authRoutes.js](server/routes/authRoutes.js):

- **Password requirements:** Minimum 8 characters, hashed with `bcryptjs` (`BCRYPT_SALT_ROUNDS`, default `12`).
- **Account lockout:** 5 consecutive failed sign-in attempts lock the account for 30 minutes (`locked_until`).
- **Rate limiting:** Login (`max: 8` per 15 minutes) and registration/password-recovery (`max: 5` per 15 minutes) are rate-limited via [server/middleware/rateLimit.js](server/middleware/rateLimit.js).
- **Session store:** Express sessions (`uls_session`) are persisted in MySQL (`express_sessions` table) with `httpOnly: true` and `sameSite: 'lax'`.
