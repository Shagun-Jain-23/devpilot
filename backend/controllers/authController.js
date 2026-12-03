const axios = require("axios");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

function redirectWithOAuthError(res, error) {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const destination = new URL("/login", frontendUrl);
  destination.searchParams.set("oauth_error", error);
  return res.redirect(destination.toString());
}

function redirectToGitHub(req, res) {
  const { GITHUB_CLIENT_ID, GITHUB_CALLBACK_URL } = process.env;

  if (!GITHUB_CLIENT_ID || !GITHUB_CALLBACK_URL) {
    return redirectWithOAuthError(res, "configuration");
  }

  const githubAuthURL = new URL("https://github.com/login/oauth/authorize");
  githubAuthURL.searchParams.set("client_id", GITHUB_CLIENT_ID);
  githubAuthURL.searchParams.set("redirect_uri", GITHUB_CALLBACK_URL);
  githubAuthURL.searchParams.set("scope", "repo,read:user");

  return res.redirect(githubAuthURL.toString());
}

async function handleGithubCallback(req, res) {
  const { code, error } = req.query;

  if (error) {
    return redirectWithOAuthError(res, "authorization_denied");
  }

  if (
    !process.env.GITHUB_CLIENT_ID ||
    !process.env.GITHUB_CLIENT_SECRET ||
    !process.env.GITHUB_CALLBACK_URL ||
    !process.env.JWT_SECRET
  ) {
    return redirectWithOAuthError(res, "configuration");
  }

  if (typeof code !== "string" || !code) {
    return redirectWithOAuthError(res, "invalid_callback");
  }

  if (mongoose.connection.readyState !== 1) {
    return redirectWithOAuthError(res, "database_unavailable");
  }

  let stage = "token_exchange";

  try {
    const tokenResponse = await axios.post(
      "https://github.com/login/oauth/access_token",
      new URLSearchParams({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
      }),
      {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );

    const accessToken = tokenResponse.data?.access_token;
    if (typeof accessToken !== "string" || !accessToken) {
      console.error(
        "GitHub OAuth token exchange did not return an access token:",
        tokenResponse.data?.error || "unknown OAuth response"
      );
      return redirectWithOAuthError(res, "token_exchange");
    }

    stage = "github_profile";
    const userResponse = await axios.get("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
    });

    const githubUser = userResponse.data;

    stage = "database_save";
    const user = await User.findOneAndUpdate(
      { githubId: githubUser.id.toString() },
      {
        githubId: githubUser.id.toString(),
        username: githubUser.login,
        avatarUrl: githubUser.avatar_url,
        email: githubUser.email,
        accessToken,
      },
      { upsert: true, new: true }
    );

    const sessionToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("devpilot_session", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    res.redirect(new URL("/dashboard", frontendUrl).toString());
  } catch (err) {
    console.error(`GitHub OAuth failed during ${stage}:`, {
      status: err.response?.status,
      message: err.response?.data?.message || err.message,
    });
    return redirectWithOAuthError(
      res,
      stage === "token_exchange"
        ? "token_exchange"
        : stage === "github_profile"
          ? "github_profile"
          : "database_save"
    );
  }
}

module.exports = { redirectToGitHub, handleGithubCallback };