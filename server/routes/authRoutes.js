const router = require('express').Router();
const { body, param, query } = require('express-validator');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const rateLimit=require('../middleware/rateLimit');
const loginLimit=rateLimit({max:8,message:'Too many login attempts. Try again in 15 minutes.'});
const recoveryLimit=rateLimit({max:5,message:'Too many account requests. Try again in 15 minutes.'});

router.post('/register', recoveryLimit,
  body('username').notEmpty().withMessage('Username is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('first_name').notEmpty().withMessage('First name is required'),
  body('last_name').notEmpty().withMessage('Last name is required'),
  authController.register
);

router.post('/login', loginLimit,
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  authController.login
);

router.post('/logout', authController.logout);

router.get('/verify-email',
  query('token').notEmpty().withMessage('Token is required'),
  authController.verifyEmail
);

router.post('/forgot-password', recoveryLimit,
  body('email').isEmail().withMessage('Valid email is required'),
  authController.forgotPassword
);

router.post('/reset-password',
  body('token').notEmpty().withMessage('Token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  authController.resetPassword
);

router.post('/change-password', requireAuth,
  body('old_password').notEmpty().withMessage('Old password is required'),
  body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
  authController.changePassword
);

router.get('/profile', requireAuth, authController.getProfile);
router.put('/profile', requireAuth, authController.updateProfile);
router.get('/me', requireAuth, authController.me);
router.get('/academic-profile',requireAuth,authController.getAcademicProfile);
router.put('/academic-profile',requireAuth,authController.updateAcademicProfile);

module.exports = router;
