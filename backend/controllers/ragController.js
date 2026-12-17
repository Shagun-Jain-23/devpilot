const askRepository = require("../services/ragService");

async function askQuestion(req, res) {
  try {
    const { question, repoId } = req.body;
    const userId = req.userId;

    if (!question?.trim() || !repoId) {
      return res.status(400).json({
        error: "Question and repository ID are required"
      });
    }
    console.log("Question:", question);
    console.log("User ID:", userId);
    console.log("Repository ID:", repoId);
    console.log("Repository ID type:", typeof repoId);

    const result = await askRepository(question, userId, repoId);

    return res.status(200).json(result);

  } catch (error) {
    console.error("RAG error:", error);

    return res.status(500).json({
      error: "Failed to generate answer"
    });
  }
}

module.exports = { askQuestion };