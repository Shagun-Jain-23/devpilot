const axios = require("axios");
const { Document } = require("@langchain/core/documents");

const MAX_FILE_SIZE = 1024 * 1024;

const IGNORED_EXTENSIONS = [
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".ico",
  ".mp4", ".mp3", ".pdf", ".zip", ".exe", ".dll",
  ".woff", ".woff2", ".ttf", ".otf",
];

const IGNORED_FOLDERS = ["node_modules", ".git", "dist", "build"];

const LOCKFILES = /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/;

async function loadRepoFiles({
  owner,
  repo,
  branch,
  accessToken,
  existingFileMap
}) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/vnd.github+json",
  };

  const response = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}`,
    { headers, params: { recursive: 1 } }
  );

  const treeData = response.data;

  if (treeData.truncated) {
    throw new Error("GitHub returned an incomplete repository tree");
  }

  const files = treeData.tree.filter((entry) => entry.type === "blob");

  const eligibleFiles = files.filter((file) => {
    return file.size && file.size <= MAX_FILE_SIZE;
  });

  const filteredFiles = eligibleFiles.filter((file) => {
    return !IGNORED_EXTENSIONS.some((ext) =>
      file.path.toLowerCase().endsWith(ext)
    );
  });

  const finalFiles = filteredFiles.filter((file) => {
    if (LOCKFILES.test(file.path)) return false;

    const folders = file.path.split("/");
    return !folders.some((folder) => IGNORED_FOLDERS.includes(folder));
  });
const filesToFetch = finalFiles.filter((file) => {
  return existingFileMap.get(file.path) !== file.sha;
});
  const fileContents = [];

  for (const file of filesToFetch) {
    // Encode each path segment so "#", "?", and spaces don't break the URL
    const encodedPath = file.path.split("/").map(encodeURIComponent).join("/");

    try {
      const response = await axios.get(
        `https://api.github.com/repos/${owner}/${repo}/contents/${encodedPath}`,
        { headers, params: { ref: branch } }
      );

      fileContents.push({
        path: file.path,
        sha: file.sha,
        content: Buffer.from(response.data.content, "base64").toString("utf-8"),
      });
    } catch (err) {
      // One failed file is skipped instead of failing the whole load
      console.error(`Skipping ${file.path}:`, err.response?.status || err.message);
    }
  }

  const documents = fileContents.map((file) => {
    return new Document({
      pageContent: file.content,
      metadata: {
        owner,
        repo,
        branch,
        filePath: file.path,
        sha: file.sha,
      },
    });
  });

  return {
  documents,
  currentFilePaths: finalFiles.map((file) => file.path)
};
}

module.exports = loadRepoFiles;