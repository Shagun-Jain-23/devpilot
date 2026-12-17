import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import RepositoryWorkspace from "../components/RepositoryWorkspace";
import "./Dashboard.css";

function Repository() {
  const { owner, repo } = useParams();
  const [repository, setRepository] = useState(null);
  const [repoId, setRepoId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tree, setTree] = useState([]);
  const [treeLoading, setTreeLoading] = useState(true);
  const [treeError, setTreeError] = useState("");
  const [treeTruncated, setTreeTruncated] = useState(false);
  const [treeWarning, setTreeWarning] = useState("");
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsCount, setDocsCount] = useState(null);
  const [docsError, setDocsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch(
      `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { credentials: "include", signal: controller.signal }
    )
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Failed to load repository");
        return data;
      })
      .then(async (data) => {
        setRepository(data);

        const responseRepoId = data.id ?? data.repoId ?? data.githubRepositoryId ?? data.githubId;
        if (responseRepoId !== undefined && responseRepoId !== null && /^[1-9]\d*$/.test(String(responseRepoId))) {
          setRepoId(String(responseRepoId));
          return;
        }

        try {
          const githubResponse = await fetch(
            `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
          );
          const githubRepository = await githubResponse.json().catch(() => ({}));
          if (githubResponse.ok && /^[1-9]\d*$/.test(String(githubRepository.id))) {
            setRepoId(String(githubRepository.id));
            return;
          }
        } catch {
          // The chat will report that the repository ID is unavailable.
        }
        setRepoId(null);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message || "Failed to load repository");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [owner, repo]);

  useEffect(() => {
    const controller = new AbortController();
    setTreeLoading(true);
    setTreeError("");

    fetch(
      `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree`,
      { credentials: "include", signal: controller.signal }
    )
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Failed to load file tree");
        return data;
      })
      .then((data) => {
        setTree(Array.isArray(data.tree) ? data.tree : []);
        setTreeTruncated(data.truncated === true);
        setTreeWarning(data.warning || "");
      })
      .catch((err) => {
        if (!controller.signal.aborted) setTreeError(err.message || "Failed to load file tree");
      })
      .finally(() => {
        if (!controller.signal.aborted) setTreeLoading(false);
      });

    return () => controller.abort();
  }, [owner, repo]);

  useEffect(() => {
    const controller = new AbortController();
    setDocsLoading(true);
    setDocsError("");
    setDocsCount(null);

    fetch(
      `http://localhost:5000/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/load`,
      { credentials: "include", signal: controller.signal }
    )
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Failed to load repository files");
        return data;
      })
      .then((data) => setDocsCount(`${data.files} files, ${data.chunks} chunks`))
      .catch((err) => {
        if (!controller.signal.aborted) setDocsError(err.message || "Failed to load repository files");
      })
      .finally(() => {
        if (!controller.signal.aborted) setDocsLoading(false);
      });

    return () => controller.abort();
  }, [owner, repo]);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-main">
        <Navbar title={repository?.full_name || repo} />
        {loading && <p className="repository-state">Loading repository...</p>}
        {!loading && error && <p className="repository-state repository-error">{error}</p>}
        {docsLoading && <p className="repository-state">Loading files for RAG...</p>}
        {!docsLoading && docsError && <p className="repository-state repository-error">{docsError}</p>}
        {!docsLoading && docsCount !== null && (
          <p className="repository-state">Loaded {docsCount}</p>
        )}
        {!loading && repository && (
          <RepositoryWorkspace
            owner={owner}
            repo={repo}
            repository={repository}
            repoId={repoId}
            tree={tree}
            treeLoading={treeLoading}
            treeError={treeError}
            treeTruncated={treeTruncated}
            treeWarning={treeWarning}
          />
        )}
      </main>
    </div>
  );
}

export default Repository;