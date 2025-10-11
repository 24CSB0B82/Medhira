const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/authMiddleware');
const { upload, transcribeAudio, summarizeText } = require('../controllers/aiController');

const router = express.Router();

router.post('/transcribe', protect, upload.single('audio'), transcribeAudio);

router.post('/summarize', protect, [body('text').notEmpty().withMessage('Text is required')], summarizeText);

module.exports = router;
