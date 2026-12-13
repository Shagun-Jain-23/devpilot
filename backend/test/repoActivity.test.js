const assert = require("node:assert/strict");
const { afterEach, beforeEach, test } = require("node:test");
const axios = require("axios");
const User = require("../models/User");
const {
  getUserRepos,
  getRepoCommits,
  getRepoContributors,
  getRepoPullRequests,
  getRepoPullRequestDetails,
  getRepoPullRequestFiles,
} = require("../controllers/repoController");

const originalGet = axios.get;
const originalFindById = User.findById;
let githubResponse;
let githubHeaders;
let requestedUrl;
let requestedOptions;

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    set() {
      return this;
    },
  };
}

async function callHandler(handler, query = {}, routeParams = {}) {
  const res = createResponse();
  await handler(
    {
      userId: "user-id",
      params: { owner: "octocat", repo: "hello-world", ...routeParams },
      query,
    },
    res
  );
  return res;
}

beforeEach(() => {
  requestedUrl = undefined;
  requestedOptions = undefined;
  githubHeaders = {};
  User.findById = async () => ({ accessToken: "server-side-token" });
  axios.get = async (url, options) => {
    requestedUrl = url;
    requestedOptions = options;
    return {
      data:
        typeof githubResponse === "function"
          ? githubResponse(url, options)
          : githubResponse,
      headers: githubHeaders,
    };
  };
});

afterEach(() => {
  axios.get = originalGet;
  User.findById = originalFindById;
});

test("commits returns mapped GitHub data and forwards page parameters", async () => {
  githubResponse = [
    {
      sha: "abc123",
      commit: {
        message: "Add feature",
        author: { name: "Octo Cat", date: "2026-01-02T03:04:05Z" },
      },
      author: { login: "octocat", avatar_url: "https://example.test/avatar.png" },
      html_url: "https://github.com/octocat/hello-world/commit/abc123",
    },
  ];

  const res = await callHandler(getRepoCommits, { page: "2", per_page: "10" });

  assert.equal(res.statusCode, 200);
  assert.equal(requestedUrl, "https://api.github.com/repos/octocat/hello-world/commits");
  assert.deepEqual(requestedOptions.params, { page: 2, per_page: 10 });
  assert.equal(requestedOptions.headers.Authorization, "Bearer server-side-token");
  assert.deepEqual(res.body.items[0], {
    sha: "abc123",
    message: "Add feature",
    author: {
      name: "Octo Cat",
      username: "octocat",
      avatarUrl: "https://example.test/avatar.png",
    },
    date: "2026-01-02T03:04:05Z",
    url: "https://github.com/octocat/hello-world/commit/abc123",
  });
  assert.equal(res.body.page, 2);
  assert.equal(res.body.hasNextPage, false);
});

test("pagination follows GitHub Link headers when the last page is full", async () => {
  githubResponse = Array.from({ length: 10 }, (_, index) => ({
    sha: `sha-${index}`,
    commit: { message: "message", author: { name: "Octo Cat", date: "2026-01-02T03:04:05Z" } },
    html_url: `https://github.com/octocat/hello-world/commit/sha-${index}`,
  }));
  githubHeaders.link = '<https://api.github.com/repos/octocat/hello-world/commits?page=2&per_page=10>; rel="prev"';

  const res = await callHandler(getRepoCommits, { page: "2", per_page: "10" });

  assert.equal(res.body.items.length, 10);
  assert.equal(res.body.hasNextPage, false);
});

test("dashboard repository counts use real open issue and pull request totals", async () => {
  githubResponse = (url) => {
    if (url === "https://api.github.com/user/repos") {
      return [
        {
          owner: { login: "octocat" },
          name: "hello-world",
          full_name: "octocat/hello-world",
          stargazers_count: 12,
          language: "JavaScript",
          forks_count: 3,
          open_issues_count: 11,
        },
      ];
    }
    githubHeaders.link = '<https://api.github.com/repos/octocat/hello-world/pulls?page=3&per_page=1>; rel="last"';
    return [{}];
  };

  const res = await callHandler(getUserRepos);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body[0].openPullRequestsCount, 3);
  assert.equal(res.body[0].openIssuesCount, 8);
});

test("contributors returns profile fields and contribution totals", async () => {
  githubResponse = [
    {
      login: "octocat",
      avatar_url: "https://example.test/avatar.png",
      html_url: "https://github.com/octocat",
      contributions: 42,
    },
  ];

  const res = await callHandler(getRepoContributors);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.items[0], {
    username: "octocat",
    avatarUrl: "https://example.test/avatar.png",
    profileUrl: "https://github.com/octocat",
    contributions: 42,
  });
});

test("commit pagination rejects invalid page values without calling GitHub", async () => {
  const res = await callHandler(getRepoCommits, { page: "0" });

  assert.equal(res.statusCode, 400);
  assert.equal(requestedUrl, undefined);
});

test("issues filter pull requests while preserving GitHub pagination", async () => {
  const { getRepoIssues } = require("../controllers/repoController");
  githubResponse = [
    {
      number: 7,
      title: "A real issue",
      body: "Details",
      state: "open",
      user: { login: "octocat", avatar_url: "avatar", html_url: "profile" },
      labels: [{ name: "bug", color: "ff0000", description: "A bug" }],
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
      closed_at: null,
      comments: 2,
      html_url: "https://github.com/octocat/hello-world/issues/7",
    },
    { number: 8, pull_request: { url: "https://api.github.com/pulls/8" } },
  ];

  const res = await callHandler(getRepoIssues, {
    state: "all",
    page: "1",
    per_page: "2",
  });

  assert.equal(res.statusCode, 200);
  assert.equal(requestedOptions.params.state, "all");
  assert.equal(res.body.items.length, 1);
  assert.equal(res.body.items[0].number, 7);
  assert.equal(res.body.items[0].labels[0].name, "bug");
  assert.equal(res.body.hasNextPage, true);
});

test("issue details include issue metadata and paginated comments", async () => {
  const { getRepoIssueDetails } = require("../controllers/repoController");
  githubResponse = (url) =>
    url.endsWith("/comments")
      ? [
          {
            id: 11,
            body: "I can reproduce this",
            user: { login: "octocat", avatar_url: "avatar", html_url: "profile" },
            created_at: "2026-01-03T00:00:00Z",
            updated_at: "2026-01-03T00:00:00Z",
            html_url: "https://github.com/octocat/hello-world/issues/7#issuecomment-11",
          },
        ]
      : {
          number: 7,
          title: "A real issue",
          body: "Details",
          state: "open",
          user: { login: "octocat", avatar_url: "avatar", html_url: "profile" },
          labels: [],
          comments: 1,
          html_url: "https://github.com/octocat/hello-world/issues/7",
        };

  const res = await callHandler(getRepoIssueDetails, { page: "1" }, { issueNumber: "7" });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.issue.number, 7);
  assert.equal(res.body.comments.items[0].body, "I can reproduce this");
});

test("pull request list includes branches, merge state, and change counts", async () => {
  githubResponse = [
    {
      number: 12,
      title: "Improve build",
      body: "Build changes",
      user: { login: "octocat", avatar_url: "avatar", html_url: "profile" },
      state: "open",
      head: { ref: "feature/build" },
      base: { ref: "main" },
      merged_at: "2026-01-03T00:00:00Z",
      additions: 8,
      deletions: 2,
      changed_files: 3,
      html_url: "https://github.com/octocat/hello-world/pull/12",
      diff_url: "https://github.com/octocat/hello-world/pull/12.diff",
      patch_url: "https://github.com/octocat/hello-world/pull/12.patch",
    },
  ];

  const res = await callHandler(getRepoPullRequests, { state: "closed" });

  assert.equal(res.statusCode, 200);
  assert.equal(requestedOptions.params.state, "closed");
  assert.equal(res.body.items[0].headBranch, "feature/build");
  assert.equal(res.body.items[0].baseBranch, "main");
  assert.equal(res.body.items[0].additions, 8);
  assert.equal(res.body.items[0].changedFiles, 3);
  assert.equal(res.body.items[0].merged, true);
});

test("pull request details and file responses include available patches", async () => {
  githubResponse = (url) =>
    url.endsWith("/files")
      ? [
          {
            filename: "src/app.js",
            status: "modified",
            additions: 2,
            deletions: 1,
            changes: 3,
            patch: "@@ -1 +1,2 @@",
            blob_url: "blob",
            raw_url: "raw",
            contents_url: "contents",
          },
        ]
      : {
          number: 12,
          title: "Improve build",
          body: "Build changes",
          state: "open",
          head: { ref: "feature/build" },
          base: { ref: "main" },
          merged: true,
          merged_at: "2026-01-03T00:00:00Z",
          additions: 2,
          deletions: 1,
          changed_files: 1,
          html_url: "https://github.com/octocat/hello-world/pull/12",
        };

  const details = await callHandler(getRepoPullRequestDetails, {}, { pullNumber: "12" });
  assert.equal(details.statusCode, 200);
  assert.equal(details.body.merged, true);
  assert.equal(details.body.mergedAt, "2026-01-03T00:00:00Z");

  const files = await callHandler(getRepoPullRequestFiles, {}, { pullNumber: "12" });
  assert.equal(files.statusCode, 200);
  assert.equal(files.body.items[0].filename, "src/app.js");
  assert.equal(files.body.items[0].patch, "@@ -1 +1,2 @@");
});