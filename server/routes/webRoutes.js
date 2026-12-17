const router = require('express').Router();
const { Op } = require('sequelize');
const { requireAuth, requireGuest } = require('../middleware/auth');
const {
  Book,
  BookCopy,
  DigitalResource,
  Announcement,
  Faq
} = require('../models/sequelize');
const authService = require('../services/authService');

const WORKSPACE_ROLES = ['administrator', 'librarian', 'student', 'staff'];

const NAV_BY_ROLE = {
  administrator: [
    { id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2-fill' },
    { id: 'catalog', label: 'Book Catalog', icon: 'bi-book-half' },
    { id: 'inventory', label: 'Inventory & QR', icon: 'bi-upc-scan' },
    { id: 'borrowings', label: 'Circulation', icon: 'bi-arrow-left-right' },
    { id: 'reservations', label: 'Reservations', icon: 'bi-bookmark-check' },
    { id: 'users', label: 'Users & Roles', icon: 'bi-people-fill' },
    { id: 'fines', label: 'Fines & Payments', icon: 'bi-cash-coin' },
    { id: 'digital', label: 'Digital Library', icon: 'bi-file-earmark-pdf' },
    { id: 'acquisitions', label: 'Acquisitions', icon: 'bi-cart-check' },
    { id: 'assets', label: 'Assets & Equipment', icon: 'bi-pc-display' },
    { id: 'facilities', label: 'Study Spaces', icon: 'bi-building' },
    { id: 'support', label: 'Support & Notices', icon: 'bi-life-preserver' },
    { id: 'reports', label: 'Reports & BI', icon: 'bi-bar-chart-line-fill' },
    { id: 'settings', label: 'System Settings', icon: 'bi-gear-fill' },
    { id: 'notifications', label: 'Notifications', icon: 'bi-bell-fill' }
  ],
  librarian: [
    { id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2-fill' },
    { id: 'catalog', label: 'Book Catalog', icon: 'bi-book-half' },
    { id: 'inventory', label: 'Inventory & QR', icon: 'bi-upc-scan' },
    { id: 'borrowings', label: 'Circulation', icon: 'bi-arrow-left-right' },
    { id: 'reservations', label: 'Reservations', icon: 'bi-bookmark-check' },
    { id: 'users', label: 'Members', icon: 'bi-people-fill' },
    { id: 'fines', label: 'Fines & Payments', icon: 'bi-cash-coin' },
    { id: 'digital', label: 'Digital Library', icon: 'bi-file-earmark-pdf' },
    { id: 'acquisitions', label: 'Acquisitions', icon: 'bi-cart-check' },
    { id: 'assets', label: 'Assets & Equipment', icon: 'bi-pc-display' },
    { id: 'facilities', label: 'Study Spaces', icon: 'bi-building' },
    { id: 'support', label: 'Support & Notices', icon: 'bi-life-preserver' },
    { id: 'reports', label: 'Reports', icon: 'bi-bar-chart-line-fill' },
    { id: 'notifications', label: 'Notifications', icon: 'bi-bell-fill' }
  ],
  student: [
    { id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2-fill' },
    { id: 'catalog', label: 'Book Catalog', icon: 'bi-book-half' },
    { id: 'borrowings', label: 'My Loans', icon: 'bi-arrow-left-right' },
    { id: 'reservations', label: 'Reservations', icon: 'bi-bookmark-check' },
    { id: 'fines', label: 'Fines & Payments', icon: 'bi-cash-coin' },
    { id: 'digital', label: 'Digital Library', icon: 'bi-file-earmark-pdf' },
    { id: 'acquisitions', label: 'Suggest a Book', icon: 'bi-lightbulb' },
    { id: 'facilities', label: 'Study Spaces', icon: 'bi-building' },
    { id: 'support', label: 'Help & Support', icon: 'bi-life-preserver' },
    { id: 'notifications', label: 'Notifications', icon: 'bi-bell-fill' }
  ],
  staff: [
    { id: 'dashboard', label: 'Overview', icon: 'bi-grid-1x2-fill' },
    { id: 'catalog', label: 'Book Catalog', icon: 'bi-book-half' },
    { id: 'borrowings', label: 'My Loans', icon: 'bi-arrow-left-right' },
    { id: 'reservations', label: 'Reservations', icon: 'bi-bookmark-check' },
    { id: 'fines', label: 'Fines & Payments', icon: 'bi-cash-coin' },
    { id: 'digital', label: 'Academic Resources', icon: 'bi-file-earmark-pdf' },
    { id: 'acquisitions', label: 'Recommend Material', icon: 'bi-lightbulb' },
    { id: 'facilities', label: 'Study Spaces', icon: 'bi-building' },
    { id: 'support', label: 'Help & Support', icon: 'bi-life-preserver' },
    { id: 'notifications', label: 'Notifications', icon: 'bi-bell-fill' }
  ]
};

const ROLE_LABELS = {
  administrator: 'Administrator',
  librarian: 'Librarian',
  student: 'Student',
  staff: 'Staff & Lecturer'
};

function resolveDashboardRole(user, requestedRole) {
  const userRoles = Array.isArray(user?.roles) ? user.roles : [];
  if (!requestedRole) {
    return WORKSPACE_ROLES.find((r) => userRoles.includes(r)) || user?.role_name || 'student';
  }
  const normalized = requestedRole === 'admin' ? 'administrator' : requestedRole.toLowerCase();
  if (!WORKSPACE_ROLES.includes(normalized)) return null;
  if (!userRoles.includes(normalized) && !userRoles.includes('administrator')) {
    return 'FORBIDDEN';
  }
  return normalized;
}

router.get('/', async (req, res) => {
  let stats = { books: 0, copies: 0, digital: 0 };
  let faqs = [];
  let announcements = [];

  try {
    const [books, copies, digital, faqRows, noticeRows] = await Promise.all([
      Book.count({ where: { status: 'active' } }),
      BookCopy.count(),
      DigitalResource.count({ where: { status: 'active' } }),
      Faq.findAll({
        attributes: ['faq_id', 'category', 'question', 'answer'],
        where: { is_active: true },
        order: [['sort_order', 'ASC'], ['faq_id', 'ASC']],
        limit: 4
      }),
      Announcement.findAll({
        attributes: ['announcement_id', 'title', 'content', 'priority', 'starts_at'],
        where: {
          is_active: true,
          starts_at: { [Op.lte]: new Date() },
          [Op.or]: [{ expires_at: null }, { expires_at: { [Op.gt]: new Date() } }]
        },
        order: [['starts_at', 'DESC']],
        limit: 3
      })
    ]);
    stats = { books, copies, digital };
    faqs = faqRows.map((f) => f.get({ plain: true }));
    announcements = noticeRows.map((a) => a.get({ plain: true }));
  } catch {
    // Render landing page gracefully even before DB initialization
  }

  res.render('pages/index', {
    title: 'Learn Without Limits',
    stats,
    faqs,
    announcements
  });
});

router.get('/login', requireGuest, (req, res) => {
  res.render('pages/login', { title: 'Sign In' });
});

router.get('/register', requireGuest, (req, res) => {
  res.render('pages/register', { title: 'Create Account' });
});

router.get('/password-recovery', (req, res) => {
  res.render('pages/password-recovery', { title: 'Password Recovery' });
});

router.get('/reset-password', (req, res) => {
  res.render('pages/reset-password', {
    title: 'Reset Password',
    token: req.query.token || ''
  });
});

router.get('/verify-email', (req, res) => {
  res.render('pages/verify-email', {
    title: 'Verify Email',
    token: req.query.token || ''
  });
});

router.post('/logout', async (req, res, next) => {
  try {
    const ipAddress = req.ip || req.socket?.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    const userId = req.session?.user?.user_id || null;
    if (userId) {
      await authService.logout(userId, ipAddress, userAgent);
    }
    req.session.destroy(() => {
      res.clearCookie('uls_session');
      res.redirect('/login');
    });
  } catch (err) {
    next(err);
  }
});

function renderDashboard(req, res) {
  const resolved = resolveDashboardRole(req.session.user, req.params.role);
  if (!resolved) {
    return res.status(404).render('errors/404', {
      title: 'Workspace Not Found',
      requestedPath: req.originalUrl
    });
  }
  if (resolved === 'FORBIDDEN') {
    return res.status(403).render('errors/403', {
      title: 'Access Denied',
      message: 'You do not have permission to open that role workspace.'
    });
  }

  return res.render('pages/dashboard', {
    title: `${ROLE_LABELS[resolved]} Workspace`,
    workspaceRole: resolved,
    roleLabel: ROLE_LABELS[resolved],
    navItems: NAV_BY_ROLE[resolved] || NAV_BY_ROLE.student
  });
}

router.get('/dashboard', requireAuth, renderDashboard);
router.get('/:role/dashboard', requireAuth, renderDashboard);
router.get('/:role/dashboard.html', requireAuth, renderDashboard);

module.exports = router;
