import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import "./CodeViewer.css";

const languageByExtension = {
  c: "c",
  cc: "cpp",
  cpp: "cpp",
  cs: "csharp",
  css: "css",
  go: "go",
  h: "c",
  hpp: "cpp",
  html: "markup",
  java: "java",
  js: "javascript",
  json: "json",
  jsx: "jsx",
  md: "markdown",
  mjs: "javascript",
  py: "python",
  rb: "ruby",
  rs: "rust",
  sh: "bash",
  sql: "sql",
  svg: "markup",
  ts: "typescript",
  tsx: "tsx",
  xml: "markup",
  yaml: "yaml",
  yml: "yaml",
};

function formatSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getLanguage(path) {
  const extension = path.split(".").pop()?.toLowerCase();
  return languageByExtension[extension] || "plaintext";
}

const syntaxStyle = {
  background: "transparent",
  fontSize: "13px",
  lineHeight: 1.55,
  margin: 0,
  minWidth: "100%",
  padding: "16px 0",
  width: "max-content",
};

function CodeViewer({ file, loading, error }) {
  if (loading) {
    return (
      <section className="code-viewer" aria-live="polite">
        <p className="code-viewer-state">Loading file contents...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="code-viewer" role="alert">
        <p className="code-viewer-state code-viewer-error">{error}</p>
      </section>
    );
  }

  if (!file) {
    return (
      <section className="code-viewer" aria-live="polite">
        <p className="code-viewer-state">Select a file to view its contents.</p>
      </section>
    );
  }

  return (
    <section className="code-viewer" aria-label={`File viewer: ${file.path}`}>
      <header className="code-viewer-header">
        <div className="code-viewer-filepath" title={file.path}>
          {file.path}
        </div>
        <div className="code-viewer-metadata">
          <span>{formatSize(file.size)}</span>
          {file.contentType && <span>{file.contentType}</span>}
        </div>
      </header>

      {file.binary ? (
        <p className="code-viewer-state">Binary file preview is unavailable.</p>
      ) : file.content === "" ? (
        <p className="code-viewer-state">This file is empty.</p>
      ) : (
        <div className="code-viewer-content">
          <SyntaxHighlighter
            language={getLanguage(file.path)}
            style={vscDarkPlus}
            showLineNumbers
            wrapLongLines
            customStyle={syntaxStyle}
            lineNumberStyle={{ color: "#6e7681", minWidth: "3.5em" }}
          >
            {file.content}
          </SyntaxHighlighter>
        </div>
      )}
    </section>
  );
}

export default CodeViewer;