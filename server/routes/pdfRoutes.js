const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { uploadPDF, getPDFStatus } = require('../controllers/pdfController');

router.use(protect);

router.post(
  '/upload',
  (req, res, next) => {
    upload.array('pdfs', 5)(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ message: 'File too large. Maximum 20MB.' });
        }
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  uploadPDF
);

router.get('/status/:chatId', getPDFStatus);

module.exports = router;