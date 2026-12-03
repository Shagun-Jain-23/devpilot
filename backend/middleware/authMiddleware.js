const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
  const token = req.cookies.devpilot_session;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid session" });
  }
}

module.exports = requireAuth;