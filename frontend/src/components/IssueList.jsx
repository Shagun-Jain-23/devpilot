import "./RepositoryActivity.css";

function IssueList({
  issues = [],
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
    <section className="activity-panel issue-list-panel" aria-label="Repository issues">
      <div className="activity-toolbar">
        <label htmlFor="issue-state">State</label>
        <select id="issue-state" value={state} onChange={(event) => onStateChange(event.target.value)}>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="all">All</option>
        </select>
      </div>

      {loading ? (
        <p className="activity-state">Loading issues...</p>
      ) : error ? (
        <p className="activity-state activity-error">{error}</p>
      ) : issues.length === 0 ? (
        <p className="activity-state">No issues found for this filter.</p>
      ) : (
        <>
          <div className="activity-list">
            {issues.map((issue) => (
              <button
                className={`activity-item issue-item${selectedNumber === issue.number ? " is-selected" : ""}`}
                type="button"
                key={issue.number}
                onClick={() => onSelect(issue.number)}
                aria-pressed={selectedNumber === issue.number}
              >
                <span className={`issue-state-icon ${issue.state}`} aria-hidden="true">
                  {issue.state === "open" ? "●" : "✓"}
                </span>
                <span className="activity-item-main">
                  <span className="activity-title">{issue.title}</span>
                  <span className="activity-subtitle">
                    #{issue.number} opened by {issue.author.username} · {issue.commentsCount} comments
                  </span>
                  {issue.labels.length > 0 && (
                    <span className="issue-labels">
                      {issue.labels.map((label) => (
                        <span
                          className="issue-label"
                          key={label.name}
                          style={{ "--label-color": `#${label.color || "8b949e"}` }}
                        >
                          {label.name}
                        </span>
                      ))}
                    </span>
                  )}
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

export default IssueList;