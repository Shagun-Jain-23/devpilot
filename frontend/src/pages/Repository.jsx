import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import FileTree from "../components/FileTree";
import CodeViewer from "../components/CodeViewer";
import "./Dashboard.css";

function formatDate(value) {
  if (!value) {
    return "Unknown";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function Repository() {
  const { owner, repo } = useParams();
  const [repository, setRepository] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");
  const [treeTruncated, setTreeTruncated] = useState(false);
  const [treeWarning, setTreeWarning] = useState("");
  const [selectedPath, setSelectedPath] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const fileRequest = useRef(null);

  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setError("");
    setRepository(null);
    fileRequest.current?.abort();
    setSelectedPath("");
    setSelectedFile(null);
    setFileError("");
    setFileLoading(false);

    fetch(
      `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { credentials: "include" }
    )
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || "Failed to load repository");
        }

        return data;
      })
      .then((data) => {
        if (!ignore) {
          setRepository(data);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || "Failed to load repository");
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
      fileRequest.current?.abort();
    };
  }, [owner, repo]);

  async function handleFileSelect(node) {
    fileRequest.current?.abort();
    const request = new AbortController();
    fileRequest.current = request;
    setSelectedPath(node.path);
    setSelectedFile(null);
    setFileError("");
    setFileLoading(true);

    const encodedPath = node.path
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");

    try {
      const response = await fetch(
        `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`,
        { credentials: "include", signal: request.signal }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Failed to load file contents");
      }

      if (!request.signal.aborted) {
        setSelectedFile(data);
      }
    } catch (err) {
      if (!request.signal.aborted) {
        setFileError(err.message || "Failed to load file contents");
      }
    } finally {
      if (!request.signal.aborted) {
        setFileLoading(false);
      }
    }
  }

  useEffect(() => {
    let ignore = false;

    setTreeLoading(true);
    setTreeError("");
    setTree([]);
    setTreeTruncated(false);
    setTreeWarning("");

    fetch(
      `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree`,
      { credentials: "include" }
    )
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.error || "Failed to load file tree");
        }

        return data;
      })
      .then((data) => {
        if (!ignore) {
          setTree(Array.isArray(data.tree) ? data.tree : []);
          setTreeTruncated(data.truncated === true);
          setTreeWarning(data.warning || "");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setTreeError(err.message || "Failed to load file tree");
        }
      })
      .finally(() => {
        if (!ignore) {
          setTreeLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [owner, repo]);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Navbar title={repository?.full_name || repo} />

        {loading && <p>Loading repository...</p>}

        {!loading && error && <p>{error}</p>}

        {!loading && repository && (
          <>
            <p>Repository Overview</p>
            <p>Name: {repository.name}</p>
            <p>Full name: {repository.full_name}</p>
            <p>Owner: {owner}</p>
            <p>Description: {repository.description || "No description"}</p>
            <p>URL: {repository.html_url}</p>
            <p>Stars: {repository.stargazers_count}</p>
            <p>Forks: {repository.forks_count}</p>
            <p>Open issues: {repository.open_issues_count}</p>
            <p>Language: {repository.language || "Not specified"}</p>
            <p>Visibility: {repository.visibility}</p>
            <p>Default branch: {repository.default_branch}</p>
            <p>Created: {formatDate(repository.created_at)}</p>
            <p>Updated: {formatDate(repository.updated_at)}</p>
          </>
        )}

        <section className="file-tree-section">
          <p>Files</p>
          <div className="repository-file-browser">
            <FileTree
              nodes={tree}
              loading={treeLoading}
              error={treeError}
              truncated={treeTruncated}
              warning={treeWarning}
              onFileSelect={handleFileSelect}
              selectedPath={selectedPath}
            />
            <CodeViewer
              file={selectedFile}
              loading={fileLoading}
              error={fileError}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

export default Repository;
