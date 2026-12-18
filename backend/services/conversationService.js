const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

async function createConversation(userId, repoId) {
  return await Conversation.create({
    userId,
    repoId
  });
}

async function getConversation(conversationId, userId, repoId) {
  return await Conversation.findOne({
    _id: conversationId,
    userId,
    repoId
  });
}

async function getRecentMessages(conversationId, limit = 6) {
  const messages = await Message.find({ conversationId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .lean();

  return messages.reverse();
}

async function saveMessage(conversationId, role, content, sources = []) {
  return await Message.create({
    conversationId,
    role,
    content,
    sources
  });
}

async function getConversations(userId, repoId) {
  return await Conversation.find({
    userId,
    repoId
  })
    .select("_id title createdAt updatedAt")
    .sort({ updatedAt: -1 })
    .lean();
}

async function getConversationMessages(conversationId) {
  return await Message.find({ conversationId })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
}

module.exports = {
  createConversation,
  getConversation,
  getRecentMessages,
  saveMessage,
  getConversations,
  getConversationMessages
};