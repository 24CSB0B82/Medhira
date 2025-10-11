const { validationResult } = require('express-validator');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const openaiClient = require('../utils/openaiClient');

const upload = multer({ dest: path.join(__dirname, '..', 'temp') });

async function transcribeAudio(req, res) {
  // Using multer single('audio') in route
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Audio file is required' });
    }

    const form = new FormData();
    form.append('file', fs.createReadStream(req.file.path));
    form.append('model', 'whisper-1');

    const response = await openaiClient.post('/audio/transcriptions', form, {
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
    });

    const text = response.data.text || response.data.transcription || '';
    return res.json({ text });
  } catch (err) {
    return res.status(500).json({ message: 'Transcription failed', error: err.message });
  } finally {
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, () => {});
    }
  }
}

async function summarizeText(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  const { text } = req.body;

  try {
    const response = await openaiClient.post('/chat/completions', {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are a medical summarization assistant. Summarize clearly and safely.' },
        { role: 'user', content: text },
      ],
      temperature: 0.2,
    });

    const summary = response.data.choices?.[0]?.message?.content?.trim() || '';
    return res.json({ summary });
  } catch (err) {
    return res.status(500).json({ message: 'Summarization failed', error: err.message });
  }
}

module.exports = { upload, transcribeAudio, summarizeText };
