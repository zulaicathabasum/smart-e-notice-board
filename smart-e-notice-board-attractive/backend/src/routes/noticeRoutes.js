const express = require('express');
const router = express.Router();
const noticeController = require('../controllers/noticeController');
const authMiddleware = require('../middleware/authMiddleware');
const uploadMiddleware = require('../middleware/uploadMiddleware');

// Public routes
// GET /api/notices
router.get('/', noticeController.getNotices);
// GET /api/notices/:id (Also increments views)
router.get('/:id', noticeController.getNoticeById);

// Admin-only protected routes
// GET /api/notices/dashboard/stats
router.get('/dashboard/stats', authMiddleware, noticeController.getDashboardStats);

// POST /api/notices (Includes file upload)
router.post('/', authMiddleware, uploadMiddleware.single('file'), noticeController.createNotice);

// PUT /api/notices/:id (Includes file upload)
router.put('/:id', authMiddleware, uploadMiddleware.single('file'), noticeController.updateNotice);

// DELETE /api/notices/:id
router.delete('/:id', authMiddleware, noticeController.deleteNotice);

module.exports = router;
