const { protect, restrictTo } = require('../middleware/authMiddleware');
const express = require('express');
const router = express.Router();
const {
  signup,
  login,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');

router.post('/signup', signup);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
// Protected — any logged in user
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

// Admin only
router.get('/admin-test', protect, restrictTo('admin'), (req, res) => {
  res.json({ message: 'Welcome admin' });
});

module.exports = router;