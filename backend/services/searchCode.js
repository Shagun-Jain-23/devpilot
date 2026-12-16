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
  },
  {
  $project: {
    _id: 0,
    content: 1,
    filePath: 1,
    loc: 1,
    sha: 1,
    score: {
      $meta: "vectorSearchScore"
    }
  }
}
]);
// console.log(JSON.stringify(results, null, 2));
return results;

}

module.exports = searchCode;