const { ChatGoogleGenerativeAI } = require("@langchain/google-genai");

const model = new ChatGoogleGenerativeAI({
  model: "gemini-3.5-flash-lite",
  temperature: 0,
});

async function generateAnswer(prompt) {
  const response = await model.invoke(prompt);
  return typeof response.content === "string"
  ? response.content
  : response.content
      .filter(block => block.type === "text")
      .map(block => block.text)
      .join("\n");
}

module.exports = generateAnswer;