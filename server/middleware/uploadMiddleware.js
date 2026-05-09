const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// ─────────────────────────────────────────────────────────────────────────────
// BUG FIX: multer's storage function runs BEFORE req.body is parsed.
// chatId comes from FormData body — so req.params.chatId is always undefined here.
// Solution: use a temp name with just timestamp + original name.
// The actual chatId-prefixed rename happens in pdfController after body is parsed.
// ─────────────────────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, `tmp_${Date.now()}_${safeName}`);  // ← no req.params/body here
  },
});

const fileFilter = (req, file, cb) => {
  const allowedMime = ['application/pdf'];
  const allowedExt = ['.pdf'];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedMime.includes(file.mimetype) && allowedExt.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024,
    files: 5,
  },
});

module.exports = upload;