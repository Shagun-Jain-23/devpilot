import "./Navbar.css";

function Navbar({ title }) {
  return (
    <div className="navbar">
      <h2 className="navbar-title">{title}</h2>
      <div className="navbar-actions">
        <span className="navbar-user">Shagun</span>
      </div>
    </div>
  );
}

export default Navbar;