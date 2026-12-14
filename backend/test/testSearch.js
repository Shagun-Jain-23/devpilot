require("dotenv").config();
const mongoose = require("mongoose");
const searchCode = require("../services/searchCode");

async function test() {
  await mongoose.connect(process.env.MONGO_URI);

  const results = await searchCode(
    "Where is GitHub authentication handled?",
    "6a9bbc538d8eeca4acf70f73",
    "1481745734"
  );

  console.log(results);

  await mongoose.disconnect();
}

test();