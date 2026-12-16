const buildContext = require("../services/buildContext");
const buildPrompt = require("../services/buildPrompt");

const mockResults = [
  {
    filePath: "backend/controllers/authController.js",
    content: "async function login(req, res) { /* login logic */ }"
  },
  {
    filePath: "backend/routes/authRoutes.js",
    content: "router.get('/login', login);"
  }
];

const question = "How does GitHub login work?";

const context = buildContext(mockResults);

const prompt = buildPrompt(question, context);

console.log(prompt);