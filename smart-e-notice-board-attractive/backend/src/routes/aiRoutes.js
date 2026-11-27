const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const authMiddleware = require('../middleware/authMiddleware');

// Public AI Routes (Used by notice board users)
// GET /api/ai/smart-search
router.get('/smart-search', aiController.smartSearch);
// POST /api/ai/translate
router.post('/translate', aiController.translate);

// Admin-only AI Routes (Used in creation form)
// POST /api/ai/generate
router.post('/generate', authMiddleware, aiController.generate);
// POST /api/ai/analyze-draft
router.post('/analyze-draft', authMiddleware, aiController.analyzeDraft);
// POST /api/ai/enhance
router.post('/enhance', authMiddleware, aiController.enhance);
// POST /api/ai/detect-duplicates
router.post('/detect-duplicates', authMiddleware, aiController.detectDuplicates);

module.exports = router;
