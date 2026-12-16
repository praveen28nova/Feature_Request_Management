import { Link } from 'react-router-dom';

export default function UnauthorizedPage({ requiredRoles }) {
  return (
    <div className="card empty narrow">
      <h2>Access Restricted</h2>
      <p className="muted">
        {requiredRoles?.length
          ? `This section requires ${requiredRoles.join(' or ')} permissions.`
          : 'You do not have permission to view this page.'}
      </p>
      <div className="actions center" style={{ marginTop: '1rem' }}>
        <Link to="/" className="btn btn-primary">
          Go to Dashboard
        </Link>
        <Link to="/requests" className="btn btn-ghost">
          View Requests
        </Link>
      </div>
    </div>
  );
}
