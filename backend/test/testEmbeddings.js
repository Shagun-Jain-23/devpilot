
require("dotenv").config();

const {
  embedDocuments,
  embedQuery,
} = require("../services/embeddingService");

async function testEmbeddings() {
  try {
    const codeChunks = [
      "function loginUser(email, password) { return authenticate(email, password); }",
      "function registerUser(name, email) { return createAccount(name, email); }",
    ];

    // Generate embeddings for code chunks
    const documentVectors = await embedDocuments(codeChunks);

    console.log("Document embeddings generated!");
    console.log("Document vectors:", documentVectors);
    console.log("Number of vectors:", documentVectors.length);
    console.log("Vector dimensions:", documentVectors[0].length);

    // Generate embedding for a user's question
    const queryVector = await embedQuery(
      "Where is the login functionality implemented?"
    );

    console.log("Query embedding generated!");
    console.log("Query vector1:", queryVector);
    console.log("Query dimensions:", queryVector.length);

  } catch (error) {
    console.error("Embedding test failed:", error);
  }
}

testEmbeddings();
