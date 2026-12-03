const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/authMiddleware");
const User = require("../models/User");
const {
  getUserRepos,
  getRepoDetails,
  getRepoTree,
  getRepoFile,
} = require("../controllers/repoController");

router.get("/user", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select("-accessToken");
  res.json(user);
});

router.get("/repos", requireAuth, getUserRepos);
router.get("/repos/:owner/:repo", requireAuth, getRepoDetails);
router.get("/repos/:owner/:repo/tree", requireAuth, getRepoTree);
router.get("/repos/:owner/:repo/contents/*path", requireAuth, getRepoFile);

module.exports = router;