const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");

// Free tier allows about 30,000 tokens per minute. A batch of 50 chunks is
// roughly 12,000 tokens, so one batch every ~25 seconds stays under the limit.
const BATCH_SIZE = 50;
const DELAY_BETWEEN_BATCHES_MS = 25000;
const MAX_RETRIES = 5;
const RETRY_BASE_MS = 30000;

// Embeddings for repository code chunks
const documentEmbeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  model: "gemini-embedding-001",
  taskType: "RETRIEVAL_DOCUMENT",
  outputDimensionality: 768,
});

// Embeddings for user questions
const queryEmbeddings = new GoogleGenerativeAIEmbeddings({
  apiKey: process.env.GEMINI_API_KEY,
  model: "gemini-embedding-001",
  taskType: "CODE_RETRIEVAL_QUERY",
  outputDimensionality: 768,
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRateLimitError(err) {
  const message = String(err?.message || "");
  return (
    err?.status === 429 ||
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED")
  );
}

// Retries a call when Gemini says the rate limit was hit.
// Waits 30s, then 60s, 120s, and so on. The per-minute limit resets after a minute.
async function withRetry(fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isRateLimitError(err) || attempt >= MAX_RETRIES) {
        throw err;
      }

      const waitMs = RETRY_BASE_MS * 2 ** attempt;
      console.warn(`Rate limited, retrying in ${waitMs / 1000}s (attempt ${attempt + 1})`);
      await sleep(waitMs);
    }
  }
}

async function embedDocuments(texts) {
  const vectors = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const batchVectors = await withRetry(() => documentEmbeddings.embedDocuments(batch));
    vectors.push(...batchVectors);

    if (i + BATCH_SIZE < texts.length) {
      await sleep(DELAY_BETWEEN_BATCHES_MS);
    }
  }

  return vectors;
}

async function embedQuery(text) {
  return withRetry(() => queryEmbeddings.embedQuery(text));
}

module.exports = {
  embedDocuments,
  embedQuery,
};