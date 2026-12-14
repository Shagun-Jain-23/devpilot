const mongoose = require("mongoose");
const CodeChunk = require("../models/CodeChunk");
const { embedQuery } = require("./embeddingService");

async function searchCode(query, userId, repoId) {
  const queryVector = await embedQuery(query);
  const results = await CodeChunk.aggregate([
  {
    $vectorSearch: {
      index: "code_vector_index",
      path: "embedding",
      queryVector: queryVector,
      numCandidates: 100,
      limit: 5,
      filter: {
        userId: new mongoose.Types.ObjectId(userId),
        repoId: repoId
      }
    }
  }
]);
return results;

}

module.exports = searchCode;