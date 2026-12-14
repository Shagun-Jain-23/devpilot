const CodeChunk = require("../models/CodeChunk");

async function storeEmbeddings(embedded, userId, repoId) {
  // Remove previous chunks for this repo so reloads don't duplicate them
  await CodeChunk.deleteMany({ userId, repoId });

  const records = embedded.map((item, index) => ({
    userId,
    repoId,
    filePath: item.metadata.filePath,
    sha: item.metadata.sha,
    chunkIndex: index,
    loc: item.metadata.loc,
    content: item.pageContent,
    embedding: item.vector,
  }));

  await CodeChunk.insertMany(records);

  return records.length;
}

module.exports = storeEmbeddings;