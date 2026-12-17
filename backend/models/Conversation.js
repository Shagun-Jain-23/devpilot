const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    repoId: {
      type: String,
      required: true
    },
    title: {
      type: String,
      default: "New Conversation"
    },
    summary: {
      type: String,
      default: ""
    },
    summarizedMessageCount: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

conversationSchema.index({
  userId: 1,
  repoId: 1,
  updatedAt: -1
});

module.exports = mongoose.model("Conversation", conversationSchema);