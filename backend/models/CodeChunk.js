const mongoose = require("mongoose");

const codeChunkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    repoId: { type: String, required: true, index: true },
    filePath: { type: String, required: true },
    sha: { type: String, required: true },
    chunkIndex: { type: Number, required: true },
    loc: { type: mongoose.Schema.Types.Mixed },
    content: { type: String, required: true },
    embedding: { type: [Number], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CodeChunk", codeChunkSchema);