const searchCode = require("./searchCode");
const buildContext = require("./buildContext");
const buildPrompt = require("./buildPrompt");
const generateAnswer = require("./llmService");
const rewriteQuery = require("./rewriteQuery");

async function askRepository(
  question,
  userId,
  repoId,
  history = [],
  summary = ""
) {
  const rewrittenQuery = await rewriteQuery(
    question,
    history,
    summary
  );

  console.log("Original question:", question);
  console.log("Rewritten query:", rewrittenQuery);

  const results = await searchCode(
    rewrittenQuery,
    userId,
    repoId
  );

  const context = buildContext(results);

  const prompt = buildPrompt(
    question,
    context,
    history,
    summary
  );

  const answer = await generateAnswer(prompt);

  return {
    answer,
    sources: [...new Set(results.map(chunk => chunk.filePath))]
  };
}

module.exports = askRepository;