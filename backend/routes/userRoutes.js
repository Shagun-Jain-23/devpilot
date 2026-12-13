const express = require("express");
const router = express.Router();
const requireAuth = require("../middleware/authMiddleware");
const User = require("../models/User");
const {
  getUserRepos,
  loadRepo,
  getRepoDetails,
  getRepoTree,
  getRepoFile,
  getRepoCommits,
  getRepoContributors,
  getRepoIssues,
  getRepoIssueDetails,
  getRepoPullRequests,
  getRepoPullRequestDetails,
  getRepoPullRequestFiles,
} = require("../controllers/repoController");

router.get("/user", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId).select("-accessToken");
  res.json(user);
});

router.get("/repos", requireAuth, getUserRepos);
router.get("/repos/:owner/:repo", requireAuth, getRepoDetails);
router.get("/repos/:owner/:repo/load", requireAuth, loadRepo);
router.get("/repos/:owner/:repo/tree", requireAuth, getRepoTree);
router.get("/repos/:owner/:repo/contents/*path", requireAuth, getRepoFile);
router.get("/repos/:owner/:repo/commits", requireAuth, getRepoCommits);
router.get("/repos/:owner/:repo/contributors", requireAuth, getRepoContributors);
router.get("/repos/:owner/:repo/issues", requireAuth, getRepoIssues);
router.get(
  "/repos/:owner/:repo/issues/:issueNumber",
  requireAuth,
  getRepoIssueDetails
);
router.get("/repos/:owner/:repo/pulls", requireAuth, getRepoPullRequests);
router.get(
  "/repos/:owner/:repo/pulls/:pullNumber",
  requireAuth,
  getRepoPullRequestDetails
);
router.get(
  "/repos/:owner/:repo/pulls/:pullNumber/files",
  requireAuth,
  getRepoPullRequestFiles
);

module.exports = router;