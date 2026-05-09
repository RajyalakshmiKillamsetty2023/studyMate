const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      default: 'New Chat',
      trim: true,
      maxlength: [100, 'Chat name cannot exceed 100 characters'],
    },
    pdfNames: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['idle', 'uploading', 'parsing', 'chunking', 'extracting', 'ready', 'error'],
      default: 'idle',
    },
    summary: {
      type: String,
      default: null,
    },
    topics: {
      type: [String],
      default: [],
    },
    suggestedQuestions: {
      type: [String],
      default: [],
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Chat', chatSchema);