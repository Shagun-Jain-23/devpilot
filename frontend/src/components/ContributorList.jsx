import "./RepositoryActivity.css";

function ContributorList({
  contributors = [],
  loading,
  error,
  page,
  hasNextPage,
  onPageChange,
}) {
  if (loading) {
    return <p className="activity-state">Loading contributors...</p>;
  }

  if (error) {
    return <p className="activity-state activity-error">{error}</p>;
  }

  if (contributors.length === 0) {
    return <p className="activity-state">No contributors found.</p>;
  }

  return (
    <section className="activity-panel" aria-label="Repository contributors">
      <div className="contributor-grid">
        {contributors.map((contributor) => (
          <a
            className="contributor-item"
            href={contributor.profileUrl}
            target="_blank"
            rel="noreferrer"
            key={contributor.username}
          >
            <img src={contributor.avatarUrl} alt="" loading="lazy" />
            <span className="contributor-name">{contributor.username}</span>
            <span className="contributor-count">
              {contributor.contributions.toLocaleString()} contributions
            </span>
          </a>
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

export default ContributorList;