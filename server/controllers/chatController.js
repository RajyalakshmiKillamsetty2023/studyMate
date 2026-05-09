const Chat = require('../models/Chat');
const Message = require('../models/Message');
const Chunk = require('../models/Chunk');
const { deleteIndex } = require('../services/pythonService');

exports.createChat = async (req, res) => {
  try {
    const { name } = req.body;
    const chat = await Chat.create({
      userId: req.user._id,
      name: name || 'New Chat',
    });

    await Message.create({
      chatId: chat._id,
      role: 'system',
      type: 'status',
      content: 'Chat started. Upload a PDF to begin.',
    });

    res.status(201).json({ message: 'Chat created', chat });
  } catch (err) {
    console.error('createChat error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .select('name status pdfNames messageCount topics createdAt updatedAt');

    res.status(200).json({ chats });
  } catch (err) {
    console.error('getChats error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getChatById = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user._id,
    });

    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    const messages = await Message.find({ chatId: chat._id })
      .sort({ createdAt: 1 });

    res.status(200).json({ chat, messages });
  } catch (err) {
    console.error('getChatById error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ← THIS was missing — frontend calls GET /api/chats/:id/messages
exports.getChatMessages = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.chatId,
      userId: req.user._id,
    });

    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    const messages = await Message.find({ chatId: chat._id })
      .sort({ createdAt: 1 });

    res.status(200).json({ messages });
  } catch (err) {
    console.error('getChatMessages error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.renameChat = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.chatId, userId: req.user._id },
      { name: name.trim() },
      { new: true }
    );

    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    res.status(200).json({ message: 'Chat renamed', chat });
  } catch (err) {
    console.error('renameChat error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteChat = async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({
      _id: req.params.chatId,
      userId: req.user._id,
    });

    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    await Message.deleteMany({ chatId: chat._id });
    await Chunk.deleteMany({ chatId: chat._id });

    try { await deleteIndex(chat._id.toString()); } catch (e) { /* non-fatal — HF Spaces may have already evicted it */ }

    res.status(200).json({ message: 'Chat deleted' });
  } catch (err) {
    console.error('deleteChat error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};