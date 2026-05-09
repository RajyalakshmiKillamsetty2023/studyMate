const mongoose = require('mongoose');

const chunkSchema = new mongoose.Schema(
  {
    chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Chat',
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
    },
    pageNumber: {
      type: Number,
      required: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    sourceFile: {
      type: String,
      required: true,
    },
    tokenCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// compound index — fast retrieval by chat, ordered by page + chunk
chunkSchema.index({ chatId: 1, pageNumber: 1, chunkIndex: 1 });

module.exports = mongoose.model('Chunk', chunkSchema);