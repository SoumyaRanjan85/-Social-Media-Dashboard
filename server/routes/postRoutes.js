const express = require('express');
const {
  getPosts,
  getCalendarPosts,
  getScheduledQueue,
  getPostById,
  createPost,
  updatePost,
  duplicatePost,
  deletePost,
  uploadMedia
} = require('../controllers/postController');
const { protect } = require('../middlewares/authMiddleware');
const { validatePost } = require('../validators/postValidator');
const upload = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.use(protect); // All post actions require auth

router.get('/', getPosts);
router.get('/calendar', getCalendarPosts);
router.get('/queue', getScheduledQueue);
router.post('/upload', upload.array('media', 5), uploadMedia);
router.get('/:id', getPostById);
router.post('/', validatePost, createPost);
router.put('/:id', validatePost, updatePost);
router.post('/:id/duplicate', duplicatePost);
router.delete('/:id', deletePost);

module.exports = router;
