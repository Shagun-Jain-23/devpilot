const express = require("express");
const { askQuestion } = require("../controllers/ragController");
const requireAuth = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/ask", requireAuth, askQuestion);

module.exports = router;