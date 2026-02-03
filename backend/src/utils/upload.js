/**
 * Multer config for request document upload (delivery document for requester download)
 */
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const baseDir = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');
const documentsDir = path.join(baseDir, 'documents');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function sanitizeFileName(name) {
  if (!name || typeof name !== 'string') return 'document';
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

/**
 * Create multer upload for request documents (single file, field name: document)
 * subDir = 'invoice' or 'tourist'
 */
function createDocumentUpload(subDir) {
  const dir = path.join(documentsDir, subDir);
  ensureDir(dir);

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      ensureDir(dir);
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || '.pdf';
      const base = sanitizeFileName(path.basename(file.originalname, path.extname(file.originalname)));
      const name = `${req.params.id}_${Date.now()}_${base}${ext}`;
      cb(null, name);
    }
  });

  return multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowed = /\.(pdf|PDF|png|PNG|jpg|jpeg|JPG|JPEG)$/;
      if (allowed.test(path.extname(file.originalname))) {
        cb(null, true);
      } else {
        cb(new Error('Only PDF and image files are allowed'));
      }
    }
  }).single('document');
}

module.exports = {
  createDocumentUpload,
  documentsDir,
  baseDir
};
