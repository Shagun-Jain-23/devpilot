import "./Sidebar.css";

function Sidebar() {
  return (
    <div className="sidebar">
      <h2 className="sidebar-logo">🚀 DevPilot</h2>

      <nav className="sidebar-nav">
        <a href="/dashboard">Dashboard</a>
        <a href="/repos">Repositories</a>
        <a href="/issues">Issues</a>
        <a href="/pull-requests">Pull Requests</a>
        <a href="/analytics">Analytics</a>
      </nav>

      <div className="sidebar-footer">
        <a href="/settings">Settings</a>
        <a href="/logout">Logout</a>
      </div>
    </div>
  );
}

export default Sidebar;