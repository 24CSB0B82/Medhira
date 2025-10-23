const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph } = require('docx');

const TEMP_DIR = path.join(__dirname, '..', 'temp');

function ensureTempDir() {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
}

async function generatePdf(summaryText, fileName) {
  ensureTempDir();
  const filePath = path.join(TEMP_DIR, `${fileName}.pdf`);
  const doc = new PDFDocument();
  const stream = fs.createWriteStream(filePath);

  return new Promise((resolve, reject) => {
    doc.pipe(stream);
    doc.fontSize(18).text('Medhira Summary', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(summaryText, { align: 'left' });
    doc.end();

    stream.on('finish', () => resolve(filePath));
    stream.on('error', reject);
  });
}

async function generateDocx(summaryText, fileName) {
  ensureTempDir();
  const filePath = path.join(TEMP_DIR, `${fileName}.docx`);

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({ text: 'Medhira Summary' }),
          new Paragraph({ text: '' }),
          ...summaryText.split('\n').map((line) => new Paragraph({ text: line })),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);
  return filePath;
}

async function generateFile(summaryText, format, fileName) {
  if (!summaryText || !format || !fileName) {
    throw new Error('Missing required parameters for file generation');
  }
  const normalizedFormat = String(format).toLowerCase();
  if (normalizedFormat === 'pdf') {
    return generatePdf(summaryText, fileName);
  }
  if (normalizedFormat === 'docx') {
    return generateDocx(summaryText, fileName);
  }
  throw new Error('Unsupported format. Use pdf or docx');
}

module.exports = { generateFile };
