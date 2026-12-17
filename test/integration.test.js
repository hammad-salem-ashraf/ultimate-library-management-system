const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sequelizeModels = require('../server/models/sequelize');
const app = require('../server/server');

async function withServer(fn) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Sequelize configures MySQL dialect and registers full relational schema models', () => {
  const { sequelize } = sequelizeModels;
  assert.equal(sequelize.getDialect(), 'mysql');
  assert.equal(sequelize.options.define.underscored, true);
  assert.equal(sequelize.options.define.freezeTableName, true);

  const expectedModels = [
    'User', 'Role', 'Permission', 'RolePermission', 'UserRole',
    'Student', 'Staff', 'Department', 'Course', 'AcademicYear',
    'Book', 'BookCopy', 'Author', 'Publisher', 'Category',
    'Borrowing', 'BorrowingItem', 'ReturnRecord', 'Renewal', 'Reservation',
    'Fine', 'Payment', 'PaymentMethod', 'FineWaiver',
    'Supplier', 'AcquisitionRequest', 'PurchaseOrder', 'PurchaseOrderItem',
    'DigitalResource', 'Notification', 'Faq', 'Announcement',
    'LibraryAsset', 'ReadingRoom', 'StudySeat', 'RoomReservation', 'VisitorLog',
    'AuditLog', 'SystemSetting', 'BackupLog'
  ];

  for (const name of expectedModels) {
    assert.ok(sequelize.models[name], `Expected Sequelize model ${name} to be registered`);
  }

  assert.ok(sequelizeModels.User.associations.Roles);
  assert.ok(sequelizeModels.Role.associations.Permissions);
  assert.ok(sequelizeModels.Book.associations.BookCopies);
  assert.ok(sequelizeModels.Borrowing.associations.BorrowingItems);
  assert.ok(sequelizeModels.Fine.associations.Payments);
  assert.ok(sequelizeModels.AuditLog.associations.User);
});

test('Express configures EJS view engine and modular view directories', () => {
  assert.equal(app.get('view engine'), 'ejs');
  const viewsDir = app.get('views');
  assert.ok(fs.existsSync(path.join(viewsDir, 'partials', 'head.ejs')));
  assert.ok(fs.existsSync(path.join(viewsDir, 'partials', 'sidebar.ejs')));
  assert.ok(fs.existsSync(path.join(viewsDir, 'partials', 'topbar.ejs')));
  assert.ok(fs.existsSync(path.join(viewsDir, 'pages', 'index.ejs')));
  assert.ok(fs.existsSync(path.join(viewsDir, 'pages', 'dashboard.ejs')));
  assert.ok(fs.existsSync(path.join(viewsDir, 'errors', '404.ejs')));
});

test('EJS pages render with Bootstrap 5 UI assets and zero inline onclick handlers', async () => {
  await withServer(async (baseUrl) => {
    const routes = [
      { path: '/', marker: 'Library services' },
      { path: '/login', marker: 'id="login-form"' },
      { path: '/register', marker: 'id="register-form"' },
      { path: '/password-recovery', marker: 'id="recovery-form"' },
      { path: '/reset-password', marker: 'id="reset-form"' },
      { path: '/verify-email', marker: 'id="verification-message"' }
    ];

    for (const route of routes) {
      const res = await fetch(baseUrl + route.path);
      assert.equal(res.status, 200, `Expected 200 for ${route.path}`);
      const html = await res.text();
      assert.ok(html.includes('/vendor/bootstrap/css/bootstrap.min.css'), `${route.path} missing Bootstrap 5 CSS`);
      assert.ok(html.includes('/vendor/bootstrap-icons/bootstrap-icons.min.css'), `${route.path} missing Bootstrap Icons CSS`);
      assert.ok(html.includes('/vendor/bootstrap/js/bootstrap.bundle.min.js'), `${route.path} missing Bootstrap 5 JS`);
      assert.ok(html.includes(route.marker), `${route.path} missing expected marker`);
      assert.equal(/onclick=/i.test(html), false, `${route.path} should not contain inline onclick attributes`);
    }
  });
});

test('Vendored Bootstrap 5, Bootstrap Icons, and Chart.js assets are served', async () => {
  await withServer(async (baseUrl) => {
    const assets = [
      '/vendor/bootstrap/css/bootstrap.min.css',
      '/vendor/bootstrap/js/bootstrap.bundle.min.js',
      '/vendor/bootstrap-icons/bootstrap-icons.min.css',
      '/vendor/chart.umd.js',
      '/assets/app.css',
      '/assets/app.js',
      '/assets/theme.js'
    ];
    for (const asset of assets) {
      const res = await fetch(baseUrl + asset);
      assert.equal(res.status, 200, `Expected 200 for ${asset}`);
    }
  });
});

test('Authentication, RBAC, and error middleware distinguish web pages from API routes', async () => {
  await withServer(async (baseUrl) => {
    const health = await fetch(baseUrl + '/api/health');
    assert.equal(health.status, 200);
    const healthBody = await health.json();
    assert.equal(healthBody.status, 'ok');

    const unauthDash = await fetch(baseUrl + '/dashboard', { redirect: 'manual' });
    assert.equal(unauthDash.status, 302);
    assert.equal(unauthDash.headers.get('location'), '/login');

    const unauthApi = await fetch(baseUrl + '/api/books');
    assert.equal(unauthApi.status, 401);
    const unauthJson = await unauthApi.json();
    assert.equal(unauthJson.success, false);

    const html404 = await fetch(baseUrl + '/non-existent-page');
    assert.equal(html404.status, 404);
    const html404Body = await html404.text();
    assert.ok(html404Body.includes('Page Not Found (404)'));

    const api404 = await fetch(baseUrl + '/api/non-existent-endpoint');
    assert.equal(api404.status, 404);
    const api404Json = await api404.json();
    assert.equal(api404Json.success, false);

    const legacyUpload = await fetch(baseUrl + '/uploads/secret.pdf');
    assert.equal(legacyUpload.status, 404);
  });
});

test('Role-based EJS dashboard and error templates render cleanly for all roles', async () => {
  const renderView = (view, locals) => new Promise((resolve, reject) => {
    app.render(view, {
      libraryName: 'Ultimate Enterprise Library',
      currentPath: '/dashboard',
      isAuthenticated: true,
      messages: { success: ['Ready'], error: [], info: [] },
      user: { user_id: 1, first_name: 'Ada', last_name: 'Lovelace', roles: ['administrator'] },
      hasRole: () => true,
      primaryRole: 'administrator',
      ...locals
    }, (err, html) => (err ? reject(err) : resolve(html)));
  });

  for (const role of ['administrator', 'librarian', 'student', 'staff']) {
    const html = await renderView('pages/dashboard', {
      title: `${role} Workspace`,
      workspaceRole: role,
      roleLabel: role.toUpperCase(),
      navItems: [{ id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2-fill' }]
    });
    assert.ok(html.includes(`data-ejs-shell="true" data-role="${role}"`));
    assert.ok(html.includes('/vendor/bootstrap/css/bootstrap.min.css'));
    assert.ok(html.includes('/vendor/bootstrap/js/bootstrap.bundle.min.js'));
    assert.ok(html.includes('/vendor/chart.umd.js'));
    assert.ok(html.includes('Ada Lovelace'));
  }

  const err403 = await renderView('errors/403', { title: 'Access Denied', message: 'Forbidden' });
  assert.ok(err403.includes('Access Denied (403)'));

  const err500 = await renderView('errors/500', { title: 'Server Error', status: 500, message: 'Oops', stack: null });
  assert.ok(err500.includes('Server Error (500)'));

  const maint = await renderView('errors/maintenance', { title: 'Maintenance', message: 'Updating' });
  assert.ok(maint.includes('Scheduled Maintenance'));
});

