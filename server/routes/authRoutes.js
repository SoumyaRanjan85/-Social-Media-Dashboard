const express = require('express');
const {
  register,
  login,
  verifyEmail,
  forgotPassword,
  resetPassword,
  googleLogin,
  getCurrentUser,
  updateProfile,
  uploadAvatar,
  changePassword
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');
const { validateRegister, validateLogin, validateProfileUpdate } = require('../validators/authValidator');
const upload = require('../middlewares/uploadMiddleware');
const { authLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

// Public routes with rate limit protection
router.post('/register', authLimiter, validateRegister, register);
router.post('/login', authLimiter, validateLogin, login);
router.get('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/google', googleLogin);

// Protected routes (require JWT verification)
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, validateProfileUpdate, updateProfile);
router.put('/password', protect, changePassword);
router.post('/avatar', protect, upload.single('avatar'), uploadAvatar);

module.exports = router;
