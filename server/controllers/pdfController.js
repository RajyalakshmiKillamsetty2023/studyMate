const path = require('path');
const fs = require('fs');
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { processPDF } = require('../services/pythonService');

// BUG-3 FIX: Removed Chunk import + Chunk.insertMany entirely.
// Python /process endpoint returns { chunk_count, summary, topics, suggested_questions }
// — NOT a chunks array. Storing chunks in MongoDB was dead code that always inserted nothing.
// FAISS on HF Spaces is the sole chunk store for Phase 1.

const saveStatusMessage = async (chatId, content, step = null) => {
  return Message.create({
    chatId,
    role: 'assistant',
    type: 'status',
    content,
    metadata: { step },
  });
};

exports.uploadPDF = async (req, res) => {
  const chatId = req.body.chatId; // ← from FormData body, not URL params (multer ordering)
  const files = req.files;

  if (!chatId) {
    return res.status(400).json({ message: 'chatId is required' });
  }

  if (!files || files.length === 0) {
    return res.status(400).json({ message: 'No PDF files uploaded' });
  }

  const chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
  if (!chat) {
    files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));
    return res.status(404).json({ message: 'Chat not found' });
  }

  await Chat.findByIdAndUpdate(chatId, { status: 'uploading' });

  // Respond immediately — client polls GET /pdf/status/:chatId every 4s
  res.status(202).json({
    message: 'Upload received. Processing started.',
    chatId,
    fileCount: files.length,
  });

  // ─── Async processing after 202 response sent ─────────────────────────────
  // BUG-5 (already fixed in app.js): unhandledRejection handler catches any
  // thrown errors here so Node doesn't crash on promise rejection.
  try {
    for (const file of files) {
      const fileName = file.originalname;

      await Chat.findByIdAndUpdate(chatId, { status: 'parsing' });
      await saveStatusMessage(chatId, `Parsing ${fileName}…`, 'parsing');

      // Call Python ML service — returns { chunk_count, summary, topics, suggested_questions }
      const result = await processPDF(file.path, fileName, chatId);

      await Chat.findByIdAndUpdate(chatId, { status: 'chunking' });
      await saveStatusMessage(chatId, `Chunking & embedding text…`, 'chunking');

      await Chat.findByIdAndUpdate(chatId, { status: 'extracting' });
      await saveStatusMessage(chatId, `Extracting topics…`, 'extracting');

      // Auto-name from PDF filename + date — only if still the default "New Chat" name
      const baseName = path.basename(fileName, '.pdf');
      const dateStr = new Date().toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short',
      });
      const autoName = `${baseName} — ${dateStr}`;

      // Conditional update: race-safe — only renames if user hasn't already renamed
      await Chat.findOneAndUpdate(
        { _id: chatId, name: { $regex: /^New Chat/ } },
        { name: autoName },
      );

      await Chat.findByIdAndUpdate(chatId, {
        status: 'ready',
        $push: { pdfNames: fileName },
        summary: result.summary,
        topics: result.topics || [],
        suggestedQuestions: result.suggested_questions || [],
        $inc: { messageCount: 4 }, // summary + suggested_questions + quick_actions + status
      });

      // Save summary bubble
      await Message.create({
        chatId,
        role: 'assistant',
        type: 'summary',
        content: result.summary,
        metadata: { sourceFile: fileName },
      });

      // Save suggested questions bubble
      await Message.create({
        chatId,
        role: 'assistant',
        type: 'suggested_questions',
        content: JSON.stringify(result.suggested_questions || []),
        metadata: { sourceFile: fileName },
      });

      // quick_actions renders null in MessageBubble — just a trigger for the UI chip row
      await Message.create({
        chatId,
        role: 'assistant',
        type: 'quick_actions',
        content: 'What would you like to do with this PDF?',
        metadata: { sourceFile: fileName },
      });

      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

      await saveStatusMessage(chatId, `${fileName} is ready. Ask me anything!`, 'ready');
    }
  } catch (err) {
    console.error('PDF processing error:', err.message);

    await Chat.findByIdAndUpdate(chatId, {
      status: 'error',
      errorMessage: err.message,
    });

    await saveStatusMessage(
      chatId,
      'Something went wrong processing your PDF. Please try again.',
      'error',
    );

    files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));
  }
};

exports.getPDFStatus = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user._id,
    }).select('status errorMessage topics summary suggestedQuestions name');

    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    res.status(200).json({ status: chat.status, chat });
  } catch (err) {
    console.error('getPDFStatus error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
