const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    chatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    type: {
      type: String,
      enum: [
        "text",
        "status",
        "summary",
        "pdf_upload",
        "error",
        "suggested_questions",
        "quick_actions",
      ],
      default: "text",
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    metadata: {
      pageRef: { type: Number, default: null },
      sourceFile: { type: String, default: null },
      step: { type: String, default: null },
      sourcePages: { type: [Number], default: [] }, // ← add this
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Message", messageSchema);
