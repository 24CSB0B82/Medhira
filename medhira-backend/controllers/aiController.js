const { validationResult } = require('express-validator');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const openaiClient = require('../utils/openaiClient');

const upload = multer({ dest: path.join(__dirname, '..', 'temp') });

/**
 * 🔊 TRANSCRIPTION CONTROLLER
 * Uses OpenAI Whisper model to convert audio → text.
 */
async function transcribeAudio(req, res) {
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

/**
 * 🧠 SUMMARIZATION CONTROLLER
 * Uses GPT to summarize transcribed or written text into a structured medical summary.
 */
async function summarizeText(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { text } = req.body;
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ message: 'Text input is required for summarization' });
  }

  try {
    const response = await openaiClient.post('/chat/completions', {
      model: 'gpt-4o-mini', // fast + cost-efficient; use 'gpt-4o' for production-grade summaries
      messages: [
        {
          role: 'system',
          content: `
You are Medhira, an intelligent AI medical assistant that creates structured, concise, and medically accurate consultation summaries.

Your goal:
- Transform doctor-patient conversations or medical notes into clear summaries.
- Use neutral and clinical language.
- Never add or assume information that isn’t explicitly mentioned.
- Present information under these labeled sections:

**Patient Complaint:**  
Briefly describe the patient’s primary issue or symptom.

**Observations & History:**  
Include details mentioned by the doctor or patient (vitals, past history, relevant context).

**Diagnosis / Impression:**  
State any diagnosis or medical impression discussed.

**Treatment / Advice:**  
List prescribed medications, recommendations, or next steps.

If some sections have no details, omit them instead of fabricating information.
Keep the summary professional, concise, and accurate.
          `.trim(),
        },
        {
          role: 'user',
          content: `Summarize the following medical text:\n\n${text}`,
        },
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
