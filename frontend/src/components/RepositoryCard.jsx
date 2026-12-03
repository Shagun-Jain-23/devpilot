import { Link } from "react-router-dom";
import "./RepositoryCard.css";

function RepositoryCard({ owner, name, stars }) {
  return (
    <Link to={`/repos/${owner}/${name}`} className="repo-card">
      <p className="repo-name">{name}</p>
      <p className="repo-stars">⭐ {stars}</p>
    </Link>
  );
}

export default RepositoryCard;