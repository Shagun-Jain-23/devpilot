import "./RepositoryActivity.css";

function IssueDetails({
  issue,
  comments = [],
  loading,
  error,
  commentsPage,
  commentsHasNextPage,
  onCommentsPageChange,
}) {
  if (loading) {
    return <section className="activity-panel"><p className="activity-state">Loading issue...</p></section>;
  }

  if (error) {
    return <section className="activity-panel"><p className="activity-state activity-error">{error}</p></section>;
  }

  if (!issue) {
    return <section className="activity-panel"><p className="activity-state">Select an issue to see its details.</p></section>;
  }

  return (
    <section className="activity-panel issue-details" aria-label={`Issue ${issue.number}`}>
      <header className="issue-detail-header">
        <div>
          <h2>{issue.title}</h2>
          <p>#{issue.number} · {issue.state} · opened by {issue.author.username}</p>
        </div>
        <a href={issue.url} target="_blank" rel="noreferrer">Open on GitHub</a>
      </header>
      <div className="issue-description">{issue.body || "No description provided."}</div>
      <h3 className="activity-section-heading">Comments ({issue.commentsCount})</h3>
      {comments.length === 0 ? (
        <p className="activity-state">No comments on this page.</p>
      ) : (
        <div className="activity-list">
          {comments.map((comment) => (
            <article className="issue-comment" key={comment.id}>
              <div className="issue-comment-meta">
                <strong>{comment.author.username}</strong>
                <time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time>
              </div>
              <p>{comment.body || "(empty comment)"}</p>
              <a href={comment.url} target="_blank" rel="noreferrer">View comment</a>
            </article>
          ))}
        </div>
      )}
      {(commentsPage > 1 || commentsHasNextPage) && (
        <div className="activity-pagination">
          <button type="button" disabled={commentsPage <= 1} onClick={() => onCommentsPageChange(commentsPage - 1)}>
            Previous comments
          </button>
          <span>Page {commentsPage}</span>
          <button type="button" disabled={!commentsHasNextPage} onClick={() => onCommentsPageChange(commentsPage + 1)}>
            More comments
          </button>
        </div>
      )}
    </section>
  );
}

export default IssueDetails;