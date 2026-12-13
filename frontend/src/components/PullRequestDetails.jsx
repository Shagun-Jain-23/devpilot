import "./RepositoryActivity.css";

function PullRequestDetails({ pullRequest, loading, error }) {
  if (loading) {
    return <section className="activity-panel"><p className="activity-state">Loading pull request...</p></section>;
  }

  if (error) {
    return <section className="activity-panel"><p className="activity-state activity-error">{error}</p></section>;
  }

  if (!pullRequest) {
    return <section className="activity-panel"><p className="activity-state">Select a pull request to see its details.</p></section>;
  }

  return (
    <section className="activity-panel issue-details" aria-label={`Pull request ${pullRequest.number}`}>
      <header className="issue-detail-header">
        <div>
          <h2>{pullRequest.title}</h2>
          <p>#{pullRequest.number} · {pullRequest.merged ? "merged" : pullRequest.state} · by {pullRequest.author.username}</p>
        </div>
        <a href={pullRequest.url} target="_blank" rel="noreferrer">Open on GitHub</a>
      </header>
      <div className="pull-request-stats">
        <span><strong>From</strong> {pullRequest.headBranch}</span>
        <span><strong>Into</strong> {pullRequest.baseBranch}</span>
        <span><strong>Changes</strong> +{pullRequest.additions ?? "?"} / -{pullRequest.deletions ?? "?"}</span>
        <span><strong>Files</strong> {pullRequest.changedFiles ?? "?"}</span>
      </div>
      <div className="issue-description">{pullRequest.body || "No description provided."}</div>
      <nav className="pull-request-links" aria-label="Pull request source links">
        {pullRequest.diffUrl && <a href={pullRequest.diffUrl} target="_blank" rel="noreferrer">View diff</a>}
        {pullRequest.patchUrl && <a href={pullRequest.patchUrl} target="_blank" rel="noreferrer">View patch</a>}
      </nav>
    </section>
  );
}

export default PullRequestDetails;