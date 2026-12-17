const router = require('express').Router();
const { body, param, query } = require('express-validator');
const bookController = require('../controllers/bookController');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const importFile=require('../middleware/dataImport');

router.use(requireAuth);

// List books
router.get('/', requirePermission('books:view'),
  query('page').optional().isInt(), query('limit').optional().isInt(),
  bookController.list);

// Search suggestions
router.get('/search/suggestions',
  requirePermission('books:view'),
  query('q').notEmpty(),
  bookController.searchSuggestions);

// Create book
router.post('/',
  requirePermission('books:create'),
  body('title').notEmpty().withMessage('Title required'),
  body('isbn').optional().notEmpty(),
  body('category_id').optional().isInt(),
  bookController.create);

router.post('/import',requirePermission('books:create'),importFile,bookController.importCatalog);

// Update book
router.put('/:id', requirePermission('books:edit'), param('id').isInt(), bookController.update);

// Delete book
router.delete('/:id', requirePermission('books:delete'), param('id').isInt(), bookController.remove);

// Archive book
router.patch('/:id/archive', requirePermission('books:delete'), param('id').isInt(), bookController.archive);

// Set authors
router.post('/:id/authors', requirePermission('books:edit'), param('id').isInt(), body('author_ids').isArray(), bookController.setAuthors);

// Set tags
router.post('/:id/tags', requirePermission('books:edit'), param('id').isInt(), body('tags').isArray(), bookController.setTags);

// --- Copies ---
router.get('/copies', requirePermission('books:view'), bookController.copyInventory);
router.get('/copies/lookup/:code', requirePermission('books:view'), bookController.copyLookup);
router.get('/copies/:copyId/condition-history', requirePermission('copies:manage'), param('copyId').isInt(), bookController.copyConditionHistory);
router.get('/copies/:copyId/qr.png', requirePermission('copies:manage'), param('copyId').isInt(), bookController.copyQr);
router.get('/:bookId/copies', requirePermission('books:view'), param('bookId').isInt(), bookController.copyList);
router.post('/:bookId/copies', requirePermission('copies:manage'), param('bookId').isInt(), bookController.copyCreate);
router.put('/copies/:copyId', requirePermission('copies:manage'), param('copyId').isInt(), bookController.copyUpdate);
router.delete('/copies/:copyId', requirePermission('copies:manage'), param('copyId').isInt(), bookController.copyRemove);
router.patch('/copies/:copyId/status', requirePermission('copies:manage'), param('copyId').isInt(), body('status').notEmpty(), bookController.copyStatus);
router.post('/:bookId/copies/generate', requirePermission('copies:manage'), param('bookId').isInt(), body('count').optional().isInt(), bookController.generateCopies);

// Keep the single-segment book route after fixed paths such as /copies.
router.get('/:id', requirePermission('books:view'), param('id').isInt(), bookController.get);

module.exports = router;
