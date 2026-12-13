const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");

const CHUNK_OPTIONS = { chunkSize: 1000, chunkOverlap: 150 };

// Values must be names that fromLanguage() supports.
const LANGUAGE_MAP = {
  js: "js",
  jsx: "js",
  ts: "js",
  tsx: "js",
  py: "python",
  java: "java",
  cpp: "cpp",
  h: "cpp",
  c: "c",
  go: "go",
  rs: "rust",
  md: "markdown",
  html: "html",
};

const splitterCache = new Map();

function getSplitter(extension) {
  const language = LANGUAGE_MAP[extension];
  const key = language || "default";

  if (!splitterCache.has(key)) {
    const splitter = language
      ? RecursiveCharacterTextSplitter.fromLanguage(language, CHUNK_OPTIONS)
      : new RecursiveCharacterTextSplitter(CHUNK_OPTIONS);

    splitterCache.set(key, splitter);
  }

  return splitterCache.get(key);
}

async function splitDocuments(documents) {
  const allChunks = [];

  for (const doc of documents) {
    const extension = doc.metadata.filePath.split(".").pop().toLowerCase();
    const splitter = getSplitter(extension);

    const chunks = await splitter.splitDocuments([doc]);

    for (const chunk of chunks) {
      chunk.pageContent = `File: ${doc.metadata.filePath}\n\n${chunk.pageContent}`;
    }

    allChunks.push(...chunks);
  }
  console.log(allChunks);
  return allChunks;
}

module.exports = splitDocuments;