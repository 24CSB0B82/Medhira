const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { uploadSummary, getUserSummaries, exportSummary } = require('../controllers/driveController');
const multer = require('multer');
const path = require('path');
const upload = multer({ dest: path.join(__dirname, '..', 'temp') });

const router = express.Router();

router.post('/upload-summary', protect, upload.single('file'), uploadSummary);
router.get('/my-summaries', protect, getUserSummaries);
router.post(
  '/export-summary',
  protect,
  [
    body('summaryText').notEmpty().withMessage('summaryText is required'),
    body('format').isIn(['pdf', 'docx']).withMessage('format must be pdf or docx'),
    body('fileName').notEmpty().withMessage('fileName is required'),
  ],
  exportSummary
);

module.exports = router;
