import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="card empty narrow">
      <h2>Page Not Found</h2>
      <p className="muted">The page you requested does not exist.</p>
      <div className="actions center" style={{ marginTop: '1rem' }}>
        <Link to="/" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
