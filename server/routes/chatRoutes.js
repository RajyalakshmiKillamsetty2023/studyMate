const express = require('express');
const router = express.Router();
const {
  createChat,
  getChats,
  getChatById,
  getChatMessages,
  renameChat,
  deleteChat,
} = require('../controllers/chatController');
const { sendMessage, getPageContent } = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');

// All chat routes require auth
router.use(protect);

// ── Chat CRUD ─────────────────────────────────────────────────────────────────
router.get('/',           getChats);
router.post('/',          createChat);
router.get('/:chatId',    getChatById);
router.delete('/:chatId', deleteChat);
router.patch('/:chatId/rename', renameChat);

// ── Messages ──────────────────────────────────────────────────────────────────
router.get('/:chatId/messages',  getChatMessages);
router.post('/:chatId/messages', sendMessage);

// ── NEXT-3: Source page content ───────────────────────────────────────────────
// Called by SourcePageModal when user clicks a source chip
router.get('/:chatId/page/:pageNumber', getPageContent);

module.exports = router;