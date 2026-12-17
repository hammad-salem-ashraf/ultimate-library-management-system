require('dotenv').config();

const path = require('path');
const fs = require('fs');
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const flash = require('connect-flash');
const MySQLStore = require('express-mysql-session')(session);

const db = require('./config/db');
const { testSequelizeConnection } = require('./config/sequelize');
const config = require('./config/config');
const sameOrigin = require('./middleware/sameOrigin');
const viewLocals = require('./middleware/viewLocals');
const maintenanceMode = require('./middleware/maintenanceMode');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const maintenance = require('./services/maintenanceService');
const backupService = require('./services/backupService');

fs.mkdirSync(config.uploadDir, { recursive: true });

const app = express();

// Trust proxy (for session cookies behind reverse proxies)
app.set('trust proxy', 1);

// EJS View Engine Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session store using MySQL
const sessionStore = new MySQLStore({
  createDatabaseTable: true,
  schema: {
    // Keep Express's serialized session store separate from the user_sessions
    // table, which stores application-level session metadata and has a
    // different schema (including a user_id foreign key).
    tableName: 'express_sessions',
    columnNames: {
      session_id: 'session_id',
      expires: 'expires',
      data: 'data'
    }
  }
}, db);

// Security & Core Express Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'", 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"]
    }
  }
}));
app.use(cors({
  origin: config.appUrl,
  credentials: true
}));
app.use(morgan('dev'));
app.use(sameOrigin);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  key: 'uls_session',
  secret: config.sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: config.sessionMaxAge,
    httpOnly: true,
    secure: config.env === 'production',
    sameSite: 'lax'
  }
}));
app.use(flash());

// Local static and vendored Bootstrap 5 / Bootstrap Icons / Chart.js assets
const publicDir = path.join(__dirname, '../public');
// Legacy upload paths must not be exposed by the public static middleware.
app.use('/uploads', (_req, res) => res.sendStatus(404));
app.use('/public/uploads', (_req, res) => res.sendStatus(404));
app.use('/vendor/bootstrap', express.static(path.join(__dirname, '../node_modules/bootstrap/dist')));
app.use('/vendor/bootstrap-icons', express.static(path.join(__dirname, '../node_modules/bootstrap-icons/font')));
app.use('/vendor', express.static(path.join(__dirname, '../node_modules/chart.js/dist')));
app.use('/assets', express.static(path.join(publicDir, 'assets')));
app.use('/public/assets', express.static(path.join(publicDir, 'assets')));

// Populate EJS locals and flash messages for all requests
app.use(viewLocals);

// Maintenance mode guard (allows health check, login/logout, and active administrators)
app.use(maintenanceMode);

// API health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount API routes
const apiRoutes = require('./routes');
app.use('/api', apiRoutes);

// Mount server-rendered EJS web routes
const webRoutes = require('./routes/webRoutes');
app.use('/', webRoutes);

// Static fallback (index disabled so EJS handles '/')
app.use('/public', express.static(publicDir, { index: false }));
app.use(express.static(publicDir, { index: false }));

// 404 & Centralized Error Handlers
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  const PORT = config.port;
  app.listen(PORT, () => {
    console.log(`[Server] Ultimate Library running on http://localhost:${PORT}`);
    console.log(`[Server] Environment: ${config.env}`);
  });

  testSequelizeConnection().catch(() => {});

  const maintenanceTimer = setInterval(
    () => maintenance.run().catch((error) => console.error('[Maintenance]', error.message)),
    15 * 60 * 1000
  );
  maintenanceTimer.unref();
  maintenance.run().catch((error) => console.error('[Maintenance]', error.message));
  backupService.start();
}

module.exports = app;
