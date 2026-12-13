import "./RepositoryActivity.css";

function PullRequestList({
  pullRequests = [],
  state,
  onStateChange,
  selectedNumber,
  onSelect,
  loading,
  error,
  page,
  hasNextPage,
  onPageChange,
}) {
  return (
    <section className="activity-panel issue-list-panel" aria-label="Pull requests">
      <div className="activity-toolbar">
        <label htmlFor="pull-state">State</label>
        <select id="pull-state" value={state} onChange={(event) => onStateChange(event.target.value)}>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="all">All</option>
        </select>
      </div>

      {loading ? (
        <p className="activity-state">Loading pull requests...</p>
      ) : error ? (
        <p className="activity-state activity-error">{error}</p>
      ) : pullRequests.length === 0 ? (
        <p className="activity-state">No pull requests found for this filter.</p>
      ) : (
        <>
          <div className="activity-list">
            {pullRequests.map((pullRequest) => (
              <button
                className={`activity-item issue-item${selectedNumber === pullRequest.number ? " is-selected" : ""}`}
                type="button"
                key={pullRequest.number}
                onClick={() => onSelect(pullRequest.number)}
                aria-pressed={selectedNumber === pullRequest.number}
              >
                <span className={`issue-state-icon ${pullRequest.merged ? "merged" : pullRequest.state}`} aria-hidden="true">
                  {pullRequest.merged ? "●" : pullRequest.state === "open" ? "●" : "✓"}
                </span>
                <span className="activity-item-main">
                  <span className="activity-title">{pullRequest.title}</span>
                  <span className="activity-subtitle">
                    #{pullRequest.number} by {pullRequest.author.username} · {pullRequest.headBranch} → {pullRequest.baseBranch}
                  </span>
                </span>
              </button>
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
        </>
      )}
    </section>
  );
}

export default PullRequestList;