import { Link } from 'react-router-dom';

const TITLES = {
  0: 'Cannot reach backend server',
  401: 'Authentication required',
  403: 'Access denied',
  404: 'Resource not found',
};

export default function ErrorState({ error, onRetry, backTo = '/', backLabel = 'Back to dashboard' }) {
  const status = error?.status ?? 0;
  return (
    <div className="card empty">
      <h2>{TITLES[status] || 'Something went wrong'}</h2>
      <p className="muted">{error?.message || 'Unable to load this view.'}</p>
      <div className="actions center" style={{ marginTop: '1rem' }}>
        {onRetry ? (
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            Try again
          </button>
        ) : null}
        {backTo ? (
          <Link className="btn btn-ghost" to={backTo}>
            {backLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
