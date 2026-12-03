import { useState } from "react";
import "./FileTree.css";

function formatSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function TreeNode({ node, depth, onFileSelect, selectedPath }) {
  const isFolder = node.type === "tree";
  const [open, setOpen] = useState(false);

  if (!isFolder) {
    return (
      <button
        type="button"
        className={`file-tree-row file${selectedPath === node.path ? " selected" : ""}`}
        style={{ paddingLeft: 8 + depth * 16 }}
        onClick={() => onFileSelect(node)}
        disabled={node.type === "commit"}
        aria-current={selectedPath === node.path ? "true" : undefined}
        title={node.type === "commit" ? "Submodule preview is unavailable" : node.path}
      >
        <span className="file-tree-icon" aria-hidden="true">
          •
        </span>
        <span className="file-tree-name">{node.name}</span>
        {node.type === "commit" && <span className="file-tree-meta">submodule</span>}
        {typeof node.size === "number" && (
          <span className="file-tree-meta">{formatSize(node.size)}</span>
        )}
      </button>
    );
  }

  const children = node.children || [];

  return (
    <div>
      <button
        type="button"
        className="file-tree-row folder"
        style={{ paddingLeft: 8 + depth * 16 }}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="file-tree-icon" aria-hidden="true">
          {open ? "▾" : "▸"}
        </span>
        <span className="file-tree-name">{node.name}</span>
      </button>

      {open && (
        <div className="file-tree-children">
          {children.length === 0 && (
            <p
              className="file-tree-message"
              style={{ paddingLeft: 8 + (depth + 1) * 16 }}
            >
              Empty folder
            </p>
          )}
          {children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={depth + 1}
              onFileSelect={onFileSelect}
              selectedPath={selectedPath}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FileTree({
  nodes,
  loading,
  error,
  truncated,
  warning,
  onFileSelect,
  selectedPath,
}) {
  if (loading) {
    return <p className="file-tree-message">Loading file tree...</p>;
  }

  if (error) {
    return <p className="file-tree-error">{error}</p>;
  }

  if (!nodes || nodes.length === 0) {
    return (
      <p className="file-tree-message">
        This repository has no files on the default branch.
      </p>
    );
  }

  return (
    <div className="file-tree" role="tree">
      {truncated && (
        <p className="file-tree-warning">
          {warning || "GitHub truncated this tree. The file list is incomplete."}
        </p>
      )}
      {nodes.map((node) => (
        <TreeNode
          key={node.path}
          node={node}
          depth={0}
          onFileSelect={onFileSelect}
          selectedPath={selectedPath}
        />
      ))}
    </div>
  );
}

export default FileTree;
