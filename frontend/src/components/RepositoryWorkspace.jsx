import { useEffect, useRef, useState } from "react";
import FileTree from "./FileTree";
import CodeViewer from "./CodeViewer";
import CommitHistory from "./CommitHistory";
import ContributorList from "./ContributorList";
import IssueList from "./IssueList";
import IssueDetails from "./IssueDetails";
import PullRequestList from "./PullRequestList";
import PullRequestDetails from "./PullRequestDetails";
import PullRequestFiles from "./PullRequestFiles";
import RepositoryChat from "./RepositoryChat";

const tabs = [
  ["overview", "Overview"],
  ["code", "Code"],
  ["commits", "Commits"],
  ["contributors", "Contributors"],
  ["issues", "Issues"],
  ["pulls", "Pull Requests"],
  ["chat", "Chat"],
];

function apiUrl(owner, repo, suffix = "") {
  return `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}${suffix}`;
}

async function readJson(url, signal) {
  const response = await fetch(url, { credentials: "include", signal });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function formatDate(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function RepositoryWorkspace({ owner, repo, repository, repoId, tree, treeLoading, treeError, treeTruncated, treeWarning }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [page, setPage] = useState(1);
  const [activity, setActivity] = useState({ items: [], hasNextPage: false });
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const [issueState, setIssueState] = useState("open");
  const [pullState, setPullState] = useState("open");

  const [selectedPath, setSelectedPath] = useState("");
  const [file, setFile] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileRequest = useRef(null);

  const [selectedIssueNumber, setSelectedIssueNumber] = useState(null);
  const [issueDetails, setIssueDetails] = useState(null);
  const [issueLoading, setIssueLoading] = useState(false);
  const [issueError, setIssueError] = useState("");
  const [issueCommentsPage, setIssueCommentsPage] = useState(1);

  const [selectedPullNumber, setSelectedPullNumber] = useState(null);
  const [pullDetails, setPullDetails] = useState(null);
  const [pullLoading, setPullLoading] = useState(false);
  const [pullError, setPullError] = useState("");
  const [pullFiles, setPullFiles] = useState({ items: [], hasNextPage: false });
  const [pullFilesPage, setPullFilesPage] = useState(1);
  const [pullFilesLoading, setPullFilesLoading] = useState(false);
  const [pullFilesError, setPullFilesError] = useState("");

  useEffect(() => {
    if (!["commits", "contributors", "issues", "pulls"].includes(activeTab)) return undefined;
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(page), per_page: "20" });
    if (activeTab === "issues") query.set("state", issueState);
    if (activeTab === "pulls") query.set("state", pullState);

    setActivityLoading(true);
    setActivityError("");
    readJson(apiUrl(owner, repo, `/${activeTab}?${query}`), controller.signal)
      .then(setActivity)
      .catch((err) => {
        if (!controller.signal.aborted) setActivityError(err.message || "Failed to load repository activity");
      })
      .finally(() => {
        if (!controller.signal.aborted) setActivityLoading(false);
      });
    return () => controller.abort();
  }, [owner, repo, activeTab, page, issueState, pullState]);

  useEffect(() => {
    if (activeTab !== "issues" || !selectedIssueNumber) {
      setIssueDetails(null);
      return undefined;
    }
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(issueCommentsPage), per_page: "20" });
    setIssueLoading(true);
    setIssueError("");
    readJson(apiUrl(owner, repo, `/issues/${selectedIssueNumber}?${query}`), controller.signal)
      .then(setIssueDetails)
      .catch((err) => {
        if (!controller.signal.aborted) setIssueError(err.message || "Failed to load issue details");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIssueLoading(false);
      });
    return () => controller.abort();
  }, [owner, repo, activeTab, selectedIssueNumber, issueCommentsPage]);

  useEffect(() => {
    if (activeTab !== "pulls" || !selectedPullNumber) {
      setPullDetails(null);
      return undefined;
    }
    const controller = new AbortController();
    setPullLoading(true);
    setPullError("");
    readJson(apiUrl(owner, repo, `/pulls/${selectedPullNumber}`), controller.signal)
      .then(setPullDetails)
      .catch((err) => {
        if (!controller.signal.aborted) setPullError(err.message || "Failed to load pull request details");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPullLoading(false);
      });
    return () => controller.abort();
  }, [owner, repo, activeTab, selectedPullNumber]);

  useEffect(() => {
    if (activeTab !== "pulls" || !selectedPullNumber) {
      setPullFiles({ items: [], hasNextPage: false });
      return undefined;
    }
    const controller = new AbortController();
    const query = new URLSearchParams({ page: String(pullFilesPage), per_page: "30" });
    setPullFilesLoading(true);
    setPullFilesError("");
    readJson(apiUrl(owner, repo, `/pulls/${selectedPullNumber}/files?${query}`), controller.signal)
      .then(setPullFiles)
      .catch((err) => {
        if (!controller.signal.aborted) setPullFilesError(err.message || "Failed to load changed files");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPullFilesLoading(false);
      });
    return () => controller.abort();
  }, [owner, repo, activeTab, selectedPullNumber, pullFilesPage]);

  async function selectFile(node) {
    fileRequest.current?.abort();
    const controller = new AbortController();
    fileRequest.current = controller;
    setSelectedPath(node.path);
    setFile(null);
    setFileError("");
    setFileLoading(true);
    const encodedPath = node.path.split("/").map(encodeURIComponent).join("/");
    try {
      const data = await readJson(apiUrl(owner, repo, `/contents/${encodedPath}`), controller.signal);
      if (!controller.signal.aborted) setFile(data);
    } catch (err) {
      if (!controller.signal.aborted) setFileError(err.message || "Failed to load file contents");
    } finally {
      if (!controller.signal.aborted) setFileLoading(false);
    }
  }

  function selectTab(tab) {
    setActiveTab(tab);
    setPage(1);
  }

  function setIssueFilter(state) {
    setIssueState(state);
    setPage(1);
    setSelectedIssueNumber(null);
    setIssueCommentsPage(1);
  }

  function setPullFilter(state) {
    setPullState(state);
    setPage(1);
    setSelectedPullNumber(null);
    setPullFilesPage(1);
  }

  return (
    <>
      <nav className="repository-tabs" role="tablist" aria-label="Repository sections">
        {tabs.map(([tab, label]) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            className={activeTab === tab ? "active" : ""}
            key={tab}
            onClick={() => selectTab(tab)}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <section className="repository-overview" role="tabpanel">
          <header className="repository-overview-header">
            <div>
              <h2>{repository.name}</h2>
              <p>{repository.description || "No description provided."}</p>
            </div>
            <a href={repository.html_url} target="_blank" rel="noreferrer">Open on GitHub</a>
          </header>
          <dl className="repository-facts">
            <div><dt>Owner</dt><dd>{owner}</dd></div>
            <div><dt>Visibility</dt><dd>{repository.visibility}</dd></div>
            <div><dt>Default branch</dt><dd>{repository.default_branch}</dd></div>
            <div><dt>Language</dt><dd>{repository.language || "Not specified"}</dd></div>
            <div><dt>Stars</dt><dd>{repository.stargazers_count}</dd></div>
            <div><dt>Forks</dt><dd>{repository.forks_count}</dd></div>
            <div><dt>Open issues and pull requests</dt><dd>{repository.open_issues_count}</dd></div>
            <div><dt>Updated</dt><dd>{formatDate(repository.updated_at)}</dd></div>
          </dl>
        </section>
      )}

      {activeTab === "code" && (
        <section className="file-tree-section" role="tabpanel">
          <h2 className="repository-section-title">Files</h2>
          <div className="repository-file-browser">
            <FileTree
              nodes={tree}
              loading={treeLoading}
              error={treeError}
              truncated={treeTruncated}
              warning={treeWarning}
              onFileSelect={selectFile}
              selectedPath={selectedPath}
            />
            <CodeViewer file={file} loading={fileLoading} error={fileError} />
          </div>
        </section>
      )}

      {activeTab === "commits" && (
        <section role="tabpanel">
          <CommitHistory
            commits={activity.items}
            loading={activityLoading}
            error={activityError}
            page={activity.page || page}
            hasNextPage={activity.hasNextPage}
            onPageChange={setPage}
          />
        </section>
      )}

      {activeTab === "contributors" && (
        <section role="tabpanel">
          <ContributorList
            contributors={activity.items}
            loading={activityLoading}
            error={activityError}
            page={activity.page || page}
            hasNextPage={activity.hasNextPage}
            onPageChange={setPage}
          />
        </section>
      )}

      {activeTab === "issues" && (
        <section className="repository-activity-layout" role="tabpanel">
          <IssueList
            issues={activity.items}
            state={issueState}
            onStateChange={setIssueFilter}
            selectedNumber={selectedIssueNumber}
            onSelect={(number) => {
              setSelectedIssueNumber(number);
              setIssueCommentsPage(1);
            }}
            loading={activityLoading}
            error={activityError}
            page={activity.page || page}
            hasNextPage={activity.hasNextPage}
            onPageChange={setPage}
          />
          <IssueDetails
            issue={issueDetails?.issue}
            comments={issueDetails?.comments?.items}
            loading={issueLoading}
            error={issueError}
            commentsPage={issueDetails?.comments?.page || issueCommentsPage}
            commentsHasNextPage={issueDetails?.comments?.hasNextPage}
            onCommentsPageChange={setIssueCommentsPage}
          />
        </section>
      )}

      {activeTab === "pulls" && (
        <section className="repository-activity-layout" role="tabpanel">
          <PullRequestList
            pullRequests={activity.items}
            state={pullState}
            onStateChange={setPullFilter}
            selectedNumber={selectedPullNumber}
            onSelect={(number) => {
              setSelectedPullNumber(number);
              setPullFilesPage(1);
            }}
            loading={activityLoading}
            error={activityError}
            page={activity.page || page}
            hasNextPage={activity.hasNextPage}
            onPageChange={setPage}
          />
          <div className="pull-request-detail-column">
            <PullRequestDetails pullRequest={pullDetails} loading={pullLoading} error={pullError} />
            <PullRequestFiles
              files={pullFiles.items}
              loading={pullFilesLoading}
              error={pullFilesError}
              page={pullFiles.page || pullFilesPage}
              hasNextPage={pullFiles.hasNextPage}
              onPageChange={setPullFilesPage}
            />
          </div>
        </section>
      )}

      {activeTab === "chat" && <RepositoryChat repository={repository} repoId={repoId} />}
    </>
  );
}

export default RepositoryWorkspace;
