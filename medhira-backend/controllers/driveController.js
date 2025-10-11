const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const { getDriveClient } = require('../utils/driveClient');
const Summary = require('../models/Summary');
const { generateFile } = require('../utils/fileGenerator');

async function uploadSummary(req, res) {
  // This endpoint expects multipart/form-data with field 'file'
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File is required' });
    }

    const drive = getDriveClient();
    const originalName = req.file.originalname || 'summary.txt';
    const fileMetadata = { name: originalName };
    const media = { mimeType: req.file.mimetype, body: fs.createReadStream(req.file.path) };

    const response = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: 'id, webViewLink',
    });

    const { id, webViewLink } = response.data;

    const summary = await Summary.create({
      userId: req.user.id,
      fileName: originalName,
      driveFileId: id,
      driveLink: webViewLink,
    });

    fs.unlink(req.file.path, () => {});

    return res.status(201).json({ message: 'File uploaded to Drive', summary });
  } catch (err) {
    return res.status(500).json({ message: 'Drive upload failed', error: err.message });
  }
}

async function getUserSummaries(req, res) {
  try {
    const summaries = await Summary.find({ userId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ summaries });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch summaries', error: err.message });
  }
}

async function exportSummary(req, res) {
  const { summaryText, format, fileName } = req.body;
  if (!summaryText || !format || !fileName) {
    return res.status(400).json({ message: 'summaryText, format, and fileName are required' });
  }

  try {
    const filePath = await generateFile(summaryText, format, fileName);

    const drive = getDriveClient();
    const fileMetadata = { name: `${fileName}.${format.toLowerCase()}` };
    const media = { body: fs.createReadStream(filePath) };

    const response = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: 'id, webViewLink',
    });

    const { id, webViewLink } = response.data;

    const summary = await Summary.create({
      userId: req.user.id,
      fileName: `${fileName}.${format.toLowerCase()}`,
      driveFileId: id,
      driveLink: webViewLink,
    });

    fs.unlink(filePath, () => {});

    return res.status(201).json({
      message: 'Summary exported and uploaded to Drive',
      link: webViewLink,
      summary,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Export failed', error: err.message });
  }
}

module.exports = { uploadSummary, getUserSummaries, exportSummary };
