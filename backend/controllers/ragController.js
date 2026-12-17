const mongoose = require("mongoose");
const askRepository = require("../services/ragService");
const getConversationMemory = require("../services/memoryService");

const {
  createConversation,
  getConversation,

  saveMessage
} = require("../services/conversationService");

async function askQuestion(req, res) {
  try {
    const { question, repoId, conversationId } = req.body;
    const userId = req.userId;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      typeof repoId !== "string" ||
      !/^\d+$/.test(repoId)
    ) {
      return res.status(400).json({
        error: "Valid question and repository ID are required"
      });
    }

    let conversation;

    if (conversationId) {
      if (!mongoose.isObjectIdOrHexString(conversationId)) {
        return res.status(400).json({
          error: "Invalid conversation ID"
        });
      }

      conversation = await getConversation(
        conversationId,
        userId,
        repoId
      );

      if (!conversation) {
        return res.status(404).json({
          error: "Conversation not found"
        });
      }
    } else {
      conversation = await createConversation(userId, repoId);
    }
    const { summary, history } = await getConversationMemory(
  conversation
);

const result = await askRepository(
  question,
  userId,
  repoId,
  history,
  summary
);
    await saveMessage(
      conversation._id,
      "user",
      question
    );

    await saveMessage(
      conversation._id,
      "assistant",
      result.answer,
      result.sources
    );

    if (conversation.title === "New Conversation") {
      conversation.title = question.trim().slice(0, 60);
    }

    conversation.updatedAt = new Date();
    await conversation.save();

    return res.status(200).json({
      conversationId: conversation._id,
      answer: result.answer,
      sources: result.sources
    });

  } catch (error) {
    console.error("RAG error:", error);

    return res.status(500).json({
      error: "Failed to generate answer"
    });
  }
}

module.exports = { askQuestion };