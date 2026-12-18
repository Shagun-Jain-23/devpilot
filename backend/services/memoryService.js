const Message = require("../models/Message");
const summarizeHistory = require("./summarizeHistory");
const { getRecentMessages } = require("./conversationService");
const estimateTokens = require("../utils/estimateTokens");

const WINDOW_SIZE = 6;
const SUMMARY_BATCH_SIZE = 4;
const MAX_BATCH_SIZE = 12;
const MAX_HISTORY_TOKENS = 3000;

async function getConversationMemory(conversation) {
  const conversationId = conversation._id;

  const totalMessages = await Message.countDocuments({
    conversationId
  });

  let summarizedCount = conversation.summarizedMessageCount;

  let pendingCount =
    totalMessages - summarizedCount - WINDOW_SIZE;

  while (pendingCount >= SUMMARY_BATCH_SIZE) {

    const messagesToSummarize = await Message.find({
      conversationId
    })
      .sort({ createdAt: 1, _id: 1 })
      .skip(summarizedCount)
      .limit(Math.min(pendingCount, MAX_BATCH_SIZE))
      .lean();

    if (messagesToSummarize.length === 0) break;

    const updatedSummary = await summarizeHistory(
      conversation.summary,
      messagesToSummarize
    );

    summarizedCount += messagesToSummarize.length;

    conversation.summary = updatedSummary;
    conversation.summarizedMessageCount = summarizedCount;

    await conversation.save();

    pendingCount =
      totalMessages - summarizedCount - WINDOW_SIZE;
  }

  const remainingCount = totalMessages - summarizedCount;

  const history = remainingCount > 0
    ? await getRecentMessages(conversationId, remainingCount)
    : [];

    console.log("Total messages:", totalMessages);
console.log("Summarized messages:", summarizedCount);
console.log("Recent history count:", history.length);
console.log("Conversation summary:", conversation.summary);
let historyTokens = history.reduce(
  (total, message) => total + estimateTokens(message.content),
  0
);

const extraMessages = [];

while (
  historyTokens > MAX_HISTORY_TOKENS &&
  history.length > 2
) {
  const removed = history.splice(0, 2);

  extraMessages.push(...removed);

  for (const message of removed) {
    historyTokens -= estimateTokens(message.content);
  }
}
if (extraMessages.length > 0) {
  const updatedSummary = await summarizeHistory(
    conversation.summary,
    extraMessages
  );

  conversation.summary = updatedSummary;

  conversation.summarizedMessageCount += extraMessages.length;

  await conversation.save();
}
console.log("History tokens:", historyTokens);
console.log("Extra messages summarized:", extraMessages.length);
console.log("Total summarized:", conversation.summarizedMessageCount);
console.log("Remaining history:", history.length);
  return {
    summary: conversation.summary,
    history
  };
}

module.exports = getConversationMemory;