const axios = require("axios");
const User = require("../models/User");

async function getUserRepos(req, res) {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const githubResponse = await axios.get("https://api.github.com/user/repos", {
      headers: { Authorization: `Bearer ${user.accessToken}` },
      params: {
        sort: "updated",
        per_page: 10,
      },
    });

    const repos = githubResponse.data.map((repo) => ({
      owner: repo.owner.login,
      name: repo.name,
      stars: repo.stargazers_count,
      language: repo.language,
      forks: repo.forks_count,
    }));

    res.json(repos);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch repositories" });
  }
}

function isValidRepoParam(value) {
  return typeof value === "string" && /^[A-Za-z0-9._-]+$/.test(value);
}

function sendGithubError(err, res) {
  const status = err.response?.status;
  const message = err.response?.data?.message;

  if (
    status === 429 ||
    (status === 403 &&
      (err.response?.headers?.["x-ratelimit-remaining"] === "0" ||
        /rate limit/i.test(message || "")))
  ) {
    const retryAfter = err.response?.headers?.["retry-after"];
    if (retryAfter) {
      res.set("Retry-After", retryAfter);
    }
    return res.status(429).json({
      error: "GitHub API rate limit reached. Please try again later.",
    });
  }

  if (status === 401) {
    return res.status(401).json({ error: "GitHub token expired or invalid" });
  }

  if (status === 403) {
    return res.status(403).json({
      error: message || "Insufficient GitHub permissions",
    });
  }

  if (status === 404) {
    return res.status(404).json({
      error: "Repository not found or you do not have access",
    });
  }

  console.error(err.response?.data || err.message);
  return res.status(502).json({ error: "GitHub API request failed" });
}

async function getRepoDetails(req, res) {
  const { owner, repo } = req.params;

  if (!isValidRepoParam(owner) || !isValidRepoParam(repo)) {
    return res.status(400).json({ error: "Invalid repository name" });
  }

  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.accessToken) {
      return res.status(401).json({ error: "GitHub account is not connected" });
    }

    const githubResponse = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      {
        headers: {
          Authorization: `Bearer ${user.accessToken}`,
          Accept: "application/vnd.github+json",
        },
      }
    );

    const repository = githubResponse.data;

    if (repository.private && !repository.permissions) {
      return res.status(403).json({
        error: "You do not have access to this repository",
      });
    }

    res.json({
      name: repository.name,
      full_name: repository.full_name,
      description: repository.description,
      html_url: repository.html_url,
      stargazers_count: repository.stargazers_count,
      forks_count: repository.forks_count,
      open_issues_count: repository.open_issues_count,
      language: repository.language,
      visibility: repository.visibility,
      default_branch: repository.default_branch,
      created_at: repository.created_at,
      updated_at: repository.updated_at,
    });
  } catch (err) {
    if (err.response) {
      return sendGithubError(err, res);
    }

    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch repository" });
  }
}

const treeCache = new Map();
const TREE_CACHE_TTL_MS = 60 * 1000;
const TREE_CACHE_LIMIT = 100;

function treeCacheKey(userId, owner, repo) {
  return `${userId}:${owner}:${repo}`;
}

function readCachedTree(key) {
  const entry = treeCache.get(key);

  if (!entry) {
    return null;
  }

  if (Date.now() > entry.expiresAt) {
    treeCache.delete(key);
    return null;
  }

  return entry.value;
}

function writeCachedTree(key, value) {
  if (treeCache.has(key)) {
    treeCache.delete(key);
  }

  if (treeCache.size >= TREE_CACHE_LIMIT) {
    const oldestKey = treeCache.keys().next().value;
    treeCache.delete(oldestKey);
  }

  treeCache.set(key, {
    value,
    expiresAt: Date.now() + TREE_CACHE_TTL_MS,
  });
}

function buildNestedTree(entries) {
  const root = { children: [] };
  const byPath = new Map();

  for (const entry of entries) {
    if (!entry || typeof entry.path !== "string" || !entry.path) {
      continue;
    }

    const parts = entry.path.split("/").filter(Boolean);
    if (parts.length === 0) {
      continue;
    }

    const isFolder = entry.type === "tree";
    byPath.set(entry.path, {
      name: parts[parts.length - 1],
      path: entry.path,
      type: entry.type || "blob",
      sha: entry.sha || null,
      size: typeof entry.size === "number" ? entry.size : null,
      children: isFolder ? [] : undefined,
    });
  }

  for (const path of [...byPath.keys()]) {
    const parts = path.split("/");
    let current = "";

    for (let index = 0; index < parts.length - 1; index += 1) {
      current = current ? `${current}/${parts[index]}` : parts[index];

      if (!byPath.has(current)) {
        byPath.set(current, {
          name: parts[index],
          path: current,
          type: "tree",
          sha: null,
          size: null,
          children: [],
        });
      }
    }
  }

  const paths = [...byPath.keys()].sort((left, right) => left.localeCompare(right));

  for (const path of paths) {
    const node = byPath.get(path);
    const slash = path.lastIndexOf("/");
    const parent = slash === -1 ? root : byPath.get(path.slice(0, slash));

    if (parent?.children) {
      parent.children.push(node);
    }
  }

  function sortNode(node) {
    if (!node.children) {
      return;
    }

    node.children.sort((left, right) => {
      const leftFolder = left.type === "tree";
      const rightFolder = right.type === "tree";

      if (leftFolder !== rightFolder) {
        return leftFolder ? -1 : 1;
      }

      return left.name.localeCompare(right.name);
    });

    node.children.forEach(sortNode);
  }

  sortNode(root);

  return root.children.map(stripEmptyChildren);
}

function stripEmptyChildren(node) {
  if (node.type !== "tree") {
    const { children, ...file } = node;
    return file;
  }

  return {
    ...node,
    children: (node.children || []).map(stripEmptyChildren),
  };
}

async function getRepoTree(req, res) {
  const { owner, repo } = req.params;

  if (!isValidRepoParam(owner) || !isValidRepoParam(repo)) {
    return res.status(400).json({ error: "Invalid repository name" });
  }

  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.accessToken) {
      return res.status(401).json({ error: "GitHub account is not connected" });
    }

    const cacheKey = treeCacheKey(user._id.toString(), owner, repo);
    const cached = readCachedTree(cacheKey);

    if (cached) {
      return res.json(cached);
    }

    const githubHeaders = {
      Authorization: `Bearer ${user.accessToken}`,
      Accept: "application/vnd.github+json",
    };

    const repoResponse = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers: githubHeaders, timeout: 15000 }
    );

    const repository = repoResponse.data;

    if (repository.private && !repository.permissions) {
      return res.status(403).json({
        error: "You do not have access to this repository",
      });
    }

    const branch = repository.default_branch;

    if (!branch || typeof branch !== "string") {
      return res.status(404).json({ error: "Repository has no default branch" });
    }

    let treePayload;

    try {
      const treeResponse = await axios.get(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}`,
        {
          headers: githubHeaders,
          params: { recursive: 1 },
          timeout: 20000,
        }
      );
      treePayload = treeResponse.data;
    } catch (err) {
      if (err.response?.status === 409) {
        const emptyPayload = {
          owner,
          repo,
          branch,
          sha: null,
          truncated: false,
          empty: true,
          count: 0,
          tree: [],
        };
        writeCachedTree(cacheKey, emptyPayload);
        return res.json(emptyPayload);
      }

      throw err;
    }

    const entries = Array.isArray(treePayload.tree) ? treePayload.tree : [];
    const truncated = treePayload.truncated === true;
    const payload = {
      owner,
      repo,
      branch,
      sha: treePayload.sha || null,
      truncated,
      empty: entries.length === 0,
      count: entries.length,
      tree: buildNestedTree(entries),
    };

    if (truncated) {
      payload.warning =
        "GitHub truncated this tree. The file list is incomplete.";
    }

    writeCachedTree(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    if (err.response) {
      return sendGithubError(err, res);
    }

    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch repository tree" });
  }
}

const MAX_INLINE_FILE_SIZE = 1024 * 1024;
const { TextDecoder } = require("util");
const BINARY_FILE_EXTENSIONS = new Set([
  "7z",
  "avif",
  "bmp",
  "class",
  "dll",
  "dylib",
  "exe",
  "gif",
  "ico",
  "jpeg",
  "jpg",
  "mp3",
  "mp4",
  "otf",
  "pdf",
  "png",
  "so",
  "tar",
  "ttf",
  "wasm",
  "wav",
  "webp",
  "woff",
  "woff2",
  "zip",
]);

function parseRepoPath(value) {
  const segments = Array.isArray(value) ? value : [value];

  if (
    segments.length === 0 ||
    segments.some(
      (segment) =>
        typeof segment !== "string" ||
        !segment ||
        segment === "." ||
        segment === ".." ||
        segment.includes("\\") ||
        /[\u0000-\u001f\u007f]/.test(segment)
    )
  ) {
    return null;
  }

  const path = segments.join("/");
  return path.length <= 1024 ? path : null;
}

function isBinaryContent(buffer, contentType, filePath) {
  const extension = filePath.split(".").pop().toLowerCase();
  if (BINARY_FILE_EXTENSIONS.has(extension)) {
    return true;
  }

  if (buffer.includes(0)) {
    return true;
  }

  if (
    typeof contentType === "string" &&
    /^(application\/(octet-stream|pdf|zip|gzip|x-7z-compressed)|image\/|audio\/|video\/|font\/)/i.test(
      contentType
    )
  ) {
    return true;
  }

  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return false;
  } catch {
    return true;
  }
}

async function getRepoFile(req, res) {
  const { owner, repo } = req.params;
  const path = parseRepoPath(req.params.path);

  if (!isValidRepoParam(owner) || !isValidRepoParam(repo)) {
    return res.status(400).json({ error: "Invalid repository name" });
  }

  if (!path) {
    return res.status(400).json({ error: "Invalid repository file path" });
  }

  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!user.accessToken) {
      return res.status(401).json({ error: "GitHub account is not connected" });
    }

    const githubResponse = await axios.get(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`,
      {
        headers: {
          Authorization: `Bearer ${user.accessToken}`,
          Accept: "application/vnd.github+json",
        },
        timeout: 15000,
        maxContentLength: MAX_INLINE_FILE_SIZE * 2,
      }
    );

    const file = githubResponse.data;

    if (!file || file.type !== "file") {
      return res.status(400).json({
        error: "The requested path is not a regular file",
      });
    }

    if (typeof file.size === "number" && file.size > MAX_INLINE_FILE_SIZE) {
      return res.status(413).json({
        error: "Files larger than 1 MiB cannot be previewed inline",
      });
    }

    if (file.size === 0) {
      return res.json({
        path: file.path || path,
        filename: file.name || path.split("/").at(-1),
        content: "",
        size: 0,
        contentType: file.content_type || null,
        binary: false,
      });
    }

    if (file.encoding !== "base64" || typeof file.content !== "string") {
      return res.status(413).json({
        error: "GitHub did not provide inline content for this file",
      });
    }

    const encodedContent = file.content.replace(/\s/g, "");
    if (
      encodedContent.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]*={0,2}$/.test(encodedContent)
    ) {
      return res.status(502).json({ error: "GitHub returned invalid file content" });
    }

    const contentBuffer = Buffer.from(encodedContent, "base64");
    const contentType = file.content_type || null;
    const binary = isBinaryContent(contentBuffer, contentType, path);

    return res.json({
      path: file.path || path,
      filename: file.name || path.split("/").at(-1),
      content: binary ? null : contentBuffer.toString("utf8"),
      size: typeof file.size === "number" ? file.size : contentBuffer.length,
      contentType,
      binary,
    });
  } catch (err) {
    if (err.response) {
      return sendGithubError(err, res);
    }

    if (err.code === "ERR_BAD_RESPONSE" || err.code === "ERR_CONTENT_LENGTH_MISMATCH") {
      return res.status(413).json({
        error: "This file is too large to preview inline",
      });
    }

    console.error(err.message);
    return res.status(500).json({ error: "Failed to fetch repository file" });
  }
}

module.exports = {
  getUserRepos,
  getRepoDetails,
  getRepoTree,
  getRepoFile,
  buildNestedTree,
};