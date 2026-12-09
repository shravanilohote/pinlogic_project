const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { UPLOAD_DIR, MAX_UPLOAD_MB } = require('../config/env');

const PINS_DIR = path.join(UPLOAD_DIR, 'pins');
const AVATARS_DIR = path.join(UPLOAD_DIR, 'avatars');

fs.mkdirSync(PINS_DIR, { recursive: true });
fs.mkdirSync(AVATARS_DIR, { recursive: true });

const ALLOWED_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function createImageUpload(targetSubdir) {
  const destinationDir = path.join(UPLOAD_DIR, targetSubdir);
  fs.mkdirSync(destinationDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, destinationDir);
    },
    filename: (_req, file, cb) => {
      const extFromMime = MIME_TO_EXT[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.png';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extFromMime}`;
      cb(null, uniqueName);
    },
  });

  return multer({
    storage,
    limits: {
      fileSize: MAX_UPLOAD_MB * 1024 * 1024,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIMES.has(file.mimetype)) {
        const err = new Error('Only PNG, JPG, WEBP, and GIF image files are allowed.');
        err.status = 400;
        return cb(err);
      }
      return cb(null, true);
    },
  });
}

function deleteUploadedFile(publicUrl) {
  if (!publicUrl || typeof publicUrl !== 'string') return;
  if (!publicUrl.startsWith('/uploads/')) return;

  const relativePath = publicUrl.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOAD_DIR, relativePath);
  if (!resolved.startsWith(path.resolve(UPLOAD_DIR))) return;

  try {
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // Ignore file cleanup errors so DB operations complete cleanly.
  }
}

module.exports = {
  PINS_DIR,
  AVATARS_DIR,
  uploadPinImage: createImageUpload('pins'),
  uploadAvatarImage: createImageUpload('avatars'),
  deleteUploadedFile,
};
