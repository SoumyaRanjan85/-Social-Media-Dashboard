const express = require('express');
const {
  getUsers,
  updateUserStatus,
  getActivityLogs,
  getScheduledPostsMonitor
} = require('../controllers/adminController');
const { protect, restrictTo } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(restrictTo('ADMIN')); // All administration endpoints require ADMIN role privileges

router.get('/users', getUsers);
router.put('/users/:id/status', updateUserStatus);
router.get('/logs', getActivityLogs);
router.get('/scheduled-posts', getScheduledPostsMonitor);

module.exports = router;
