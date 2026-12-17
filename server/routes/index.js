const router = require('express').Router();

// Health
router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
router.use('/auth', require('./authRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
// Notification, settings and audit routes
router.use('/notifications', require('./notificationRoutes'));
router.use('/reports', require('./reportRoutes'));
router.use('/settings', require('./settingsRoutes'));
router.use('/audit', require('./auditRoutes'));
router.use('/academic-calendar',require('./academicCalendarRoutes'));
router.use('/digital-resources', require('./digitalResourceRoutes'));
router.use('/acquisitions', require('./acquisitionRoutes'));
router.use('/assets', require('./assetRoutes'));
router.use('/facilities', require('./facilityRoutes'));
router.use('/community', require('./communityRoutes'));
router.use('/procurement', require('./procurementRoutes'));

// User management routes
router.use('/users', require('./userRoutes'));
router.use('/roles', require('./roleRoutes'));

// Book routes
router.use('/books', require('./bookRoutes'));
router.use('/catalog-data', require('./catalogMetadataRoutes'));
router.use('/inventory-sessions',require('./stocktakeRoutes'));

// Borrowing routes
router.use('/borrowings', require('./borrowingRoutes'));

// Return routes
router.use('/returns', require('./returnRoutes'));

// Renewal routes
router.use('/renewals', require('./renewalRoutes'));

// Reservation routes
router.use('/reservations', require('./reservationRoutes'));

// Fine routes
router.use('/fines', require('./fineRoutes'));

// Payment routes
router.use('/payments', require('./paymentRoutes'));

// 404 for API
router.use((req, res) => {
  res.status(404).json({ success: false, message: 'API route not found' });
});

module.exports = router;
