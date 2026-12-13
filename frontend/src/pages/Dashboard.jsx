import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import StatCard from "../components/StatCard";
import RepositoryCard from "../components/RepositoryCard";
import "./Dashboard.css";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [repositories, setRepositories] = useState([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [reposError, setReposError] = useState("");

  useEffect(() => {
    let ignore = false;

    fetch("http://localhost:5000/api/user", { credentials: "include" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Failed to load user");
        return data;
      })
      .then((data) => {
        if (!ignore) setUser(data);
      })
      .catch((err) => console.error(err));

    fetch("http://localhost:5000/api/repos", { credentials: "include" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Failed to load repositories");
        return data;
      })
      .then((data) => {
        if (!ignore) setRepositories(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!ignore) setReposError(err.message || "Failed to load repositories");
      })
      .finally(() => {
        if (!ignore) setLoadingRepos(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const issuesAvailable = repositories.every(
    (repository) => Number.isInteger(repository.openIssuesCount)
  );
  const pullRequestsAvailable = repositories.every(
    (repository) => Number.isInteger(repository.openPullRequestsCount)
  );
  const issueCount = repositories.reduce(
    (total, repository) => total + (repository.openIssuesCount || 0),
    0
  );
  const pullRequestCount = repositories.reduce(
    (total, repository) => total + (repository.openPullRequestsCount || 0),
    0
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Navbar title={user ? `Good morning, ${user.username} 👋` : "Loading..."} />

        <div className="stats-row">
          <StatCard label="Repositories" value={loadingRepos ? "…" : repositories.length} />
          <StatCard
            label="Open Issues"
            value={loadingRepos ? "…" : issuesAvailable ? issueCount : "—"}
          />
          <StatCard
            label="Open PRs"
            value={loadingRepos ? "…" : pullRequestsAvailable ? pullRequestCount : "—"}
          />
        </div>

        <h3 className="section-title">Your Repositories</h3>

        <div className="repos-row">
          {loadingRepos && <p>Loading repositories...</p>}

          {!loadingRepos && reposError && <p className="repository-error">{reposError}</p>}

          {!loadingRepos && !reposError && repositories.length === 0 && (
            <p>No repositories found.</p>
          )}

          {repositories.map((repo) => (
            <RepositoryCard
              key={repo.name}
              owner={repo.owner}
              name={repo.name}
              stars={repo.stars}
            />
          ))}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;