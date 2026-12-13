import "./RepositoryActivity.css";

function CommitHistory({
  commits = [],
  loading,
  error,
  page,
  hasNextPage,
  onPageChange,
}) {
  if (loading) {
    return <p className="activity-state">Loading commits...</p>;
  }

  if (error) {
    return <p className="activity-state activity-error">{error}</p>;
  }

  if (commits.length === 0) {
    return <p className="activity-state">No commits found.</p>;
  }

  return (
    <section className="activity-panel" aria-label="Commit history">
      <div className="activity-list">
        {commits.map((commit) => (
          <article className="activity-item commit-item" key={commit.sha}>
            <div className="activity-item-main">
              <a className="activity-title" href={commit.url} target="_blank" rel="noreferrer">
                {commit.message.split("\n")[0] || "Untitled commit"}
              </a>
              <p className="activity-subtitle">
                {commit.author.name} · {new Date(commit.date).toLocaleString()}
              </p>
            </div>
            <code className="activity-sha">{commit.sha.slice(0, 7)}</code>
          </article>
        ))}
      </div>
      <div className="activity-pagination">
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <span>Page {page}</span>
        <button type="button" disabled={!hasNextPage} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </section>
  );
}

export default CommitHistory;