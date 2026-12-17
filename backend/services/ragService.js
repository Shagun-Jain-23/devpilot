const searchCode = require("./searchCode");
const buildContext = require("./buildContext");
const buildPrompt = require("./buildPrompt");
const generateAnswer = require("./llmService");
async function askRepository(question, userId, repoId){
    // 1. Retrieve relevant code chunks
  const results = await searchCode(question, userId, repoId);
  console.log("Retrieved chunks:", results.length);

console.log(results.map(chunk => ({
  filePath: chunk.filePath,
  score: chunk.score
})));
  // 2. Convert retrieved chunks into context
  const context = buildContext(results);
    // 3. Construct the augmented prompt
  const prompt = buildPrompt(question, context);
  // 4. Generate the final answer
  const answer = await generateAnswer(prompt);
    return {
    answer,
    sources: [...new Set(results.map(chunk => chunk.filePath))]
  };

}
module.exports = askRepository;