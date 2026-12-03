const express = require("express");
const router = express.Router();
const { redirectToGitHub, handleGithubCallback } = require("../controllers/authController");

router.get("/github", redirectToGitHub);
router.get("/github/callback", handleGithubCallback);

module.exports = router;