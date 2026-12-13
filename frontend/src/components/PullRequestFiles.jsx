import "./RepositoryActivity.css";

function PullRequestFiles({ files = [], loading, error, page, hasNextPage, onPageChange }) {
  if (loading) {
    return <p className="activity-state">Loading changed files...</p>;
  }

  if (error) {
    return <p className="activity-state activity-error">{error}</p>;
  }

  if (files.length === 0) {
    return <p className="activity-state">No changed files on this page.</p>;
  }

  return (
    <section className="activity-panel" aria-label="Changed files">
      <div className="activity-list">
        {files.map((file) => (
          <article className="pull-request-file" key={file.filename}>
            <header>
              {file.blobUrl ? (
                <a href={file.blobUrl} target="_blank" rel="noreferrer">{file.filename}</a>
              ) : (
                <strong>{file.filename}</strong>
              )}
              <span className="file-change-counts">
                <span className="additions">+{file.additions}</span>
                <span className="deletions">−{file.deletions}</span>
                <span>{file.status}</span>
              </span>
            </header>
            {file.patch ? (
              <pre className="pull-request-patch">{file.patch}</pre>
            ) : (
              <p className="activity-subtitle">GitHub did not provide an inline patch for this file.</p>
            )}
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

export default PullRequestFiles;