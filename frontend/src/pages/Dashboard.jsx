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

  useEffect(() => {
    fetch("http://localhost:5000/api/user", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setUser(data))
      .catch((err) => console.error(err));

    fetch("http://localhost:5000/api/repos", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        setRepositories(data);
        setLoadingRepos(false);
      })
      .catch((err) => {
        console.error(err);
        setLoadingRepos(false);
      });
  }, []);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Navbar title={user ? `Good morning, ${user.username} 👋` : "Loading..."} />

        <div className="stats-row">
          <StatCard label="Repos" value={repositories.length} />
          <StatCard label="Issues" value={12} />
          <StatCard label="PRs" value={18} />
        </div>

        <h3 className="section-title">Your Repositories</h3>

        <div className="repos-row">
          {loadingRepos && <p>Loading repositories...</p>}

          {!loadingRepos && repositories.length === 0 && (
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