require("dotenv").config();
const searchCode = require("../services/searchCode");


const mongoose = require("mongoose");
const askRepository = require("../services/ragService");

async function testRag() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const question = "How does incremental indexing work?";

    const userId = "6a9bbc538d8eeca4acf70f73";
    const repoId = "1481745734";

    const result = await askRepository(question, userId, repoId);
    const results = await searchCode(question, userId, repoId);
    console.log(
  results.map(r => ({
    filePath: r.filePath,
    score: r.score
  }))
);

    console.log("\nAI ANSWER:\n", result.answer);

    console.log("\nSOURCE FILES:\n", result.sources);

  } catch (error) {
    console.error("RAG test failed:", error);
  } finally {
    await mongoose.disconnect();
  }
}

testRag();