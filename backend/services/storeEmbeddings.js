const CodeChunk = require("../models/CodeChunk");

async function storeEmbeddings(
  embedded,
  userId,
  repoId,
  filesToRemove = []
) {
  if (embedded.some((item) => !item.vector || item.vector.length !== 768)) {
  throw new Error("Invalid embedding detected. Aborting index update.");
}
  // Remove previous chunks for this repo so reloads don't duplicate them
  if (filesToRemove.length > 0) {
  await CodeChunk.deleteMany({
    userId,
    repoId,
    filePath: { $in: filesToRemove },
  });
}
const fileChunkCounts = new Map();
  const records = embedded.map((item) => {
  const filePath = item.metadata.filePath;

  const chunkIndex = fileChunkCounts.get(filePath) || 0;

  fileChunkCounts.set(filePath, chunkIndex + 1);

  return {
    userId,
    repoId,
    filePath,
    sha: item.metadata.sha,
    chunkIndex,
    loc: item.metadata.loc,
    content: item.pageContent,
    embedding: item.vector,
  };
});

  if (records.length > 0) {
  await CodeChunk.insertMany(records);
}

return records.length;
}

module.exports = storeEmbeddings;