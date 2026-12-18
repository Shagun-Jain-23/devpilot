const express = require("express");

const {
  askQuestion,
  listConversations,
  listMessages
} = require("../controllers/ragController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/ask", authMiddleware, askQuestion);

router.get(
  "/conversations/:repoId",
  authMiddleware,
  listConversations
);

router.get(
  "/conversations/:repoId/:conversationId/messages",
  authMiddleware,
  listMessages
);

module.exports = router;