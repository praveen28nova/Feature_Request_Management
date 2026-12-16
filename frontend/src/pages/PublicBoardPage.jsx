import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { featureRequestsApi } from '../api/endpoints.js';
import useApi from '../hooks/useApi.js';
import useUrlFilters from '../hooks/useUrlFilters.js';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Pagination from '../components/Pagination.jsx';
import Modal from '../components/Modal.jsx';
import { StatusBadge, VisibilityBadge } from '../components/Badges.jsx';
import { FEATURE_STATUSES, formatDateTime, formatStatus } from '../utils/format.js';
import { canViewDetailRoute } from '../utils/permissions.js';

export default function PublicBoardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { get, set, reset } = useUrlFilters();

  const status = get('status', '');
  const page = Math.max(0, Number.parseInt(get('page', '0'), 10) || 0);
  const size = Math.min(100, Math.max(1, Number.parseInt(get('size', '12'), 10) || 12));

  const [selectedPublicItem, setSelectedPublicItem] = useState(null);

  const { data: pageData, error, loading, reload } = useApi(
    (signal) =>
      featureRequestsApi.listPublic(
        {
          status: status || undefined,
          page,
          size,
        },
        signal,
      ),
    [status, page, size],
  );

  const items = pageData?.content || [];

  function handleOpenItem(item) {
    if (canViewDetailRoute(item, user)) {
      navigate(`/requests/${item.id}`);
    } else {
      setSelectedPublicItem(item);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Public Feature Board</h1>
          <p className="page-subtitle">
            Browse all publicly visible feature requests and their current roadmap status.
          </p>
        </div>
        <div className="actions">
          <Link to="/requests/new" className="btn btn-primary">
            + Submit Request
          </Link>
        </div>
      </div>

      <section className="card">
        <div className="filters">
          <select
            aria-label="Filter public requests by status"
            value={status}
            onChange={(e) => set('status', e.target.value)}
          >
            <option value="">All statuses</option>
            {FEATURE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {formatStatus(s)}
              </option>
            ))}
          </select>

          {status ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={reset}>
              Clear filter
            </button>
          ) : null}
        </div>
      </section>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !pageData ? (
        <Spinner label="Loading public board…" />
      ) : items.length === 0 ? (
        <div className="card empty">
          <h2>No public requests found</h2>
          <p className="muted">
            {status
              ? `There are no public requests with status "${formatStatus(status)}".`
              : 'No public feature requests are currently available.'}
          </p>
          <div className="actions center" style={{ marginTop: '1rem' }}>
            {status ? (
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Show all public requests
              </button>
            ) : null}
            <Link to="/requests/new" className="btn btn-primary">
              Submit Feature Request
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className={`card-grid${loading ? ' is-loading' : ''}`}>
            {items.map((item) => (
              <article key={item.id} className="card board-card">
                <div>
                  <div className="actions" style={{ justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                    <span className="mono small muted">{item.requestNo}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 style={{ marginBottom: '0.25rem' }}>{item.title}</h3>
                  <p className="board-card-desc">{item.description}</p>
                  {item.adminRemarks ? (
                    <div className="remarks-box" style={{ marginTop: '0.75rem', padding: '0.55rem 0.75rem' }}>
                      <span className="small" style={{ fontWeight: 600 }}>Admin remarks</span>
                      <p className="small muted" style={{ margin: '0.2rem 0 0' }}>{item.adminRemarks}</p>
                    </div>
                  ) : null}
                </div>

                <div className="board-card-foot">
                  <span>
                    {item.createdBy?.name || 'Community User'} · {formatDateTime(item.createdAt)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => handleOpenItem(item)}
                  >
                    Details
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="card table-card">
            <Pagination
              pageData={pageData}
              size={size}
              onPageChange={(nextPage) => set('page', nextPage)}
              onSizeChange={(nextSize) => set('size', nextSize)}
            />
          </div>
        </>
      )}

      {selectedPublicItem ? (
        <Modal
          title={selectedPublicItem.title}
          onClose={() => setSelectedPublicItem(null)}
          footer={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setSelectedPublicItem(null)}
            >
              Close
            </button>
          }
        >
          <div className="badges" style={{ marginTop: 0, marginBottom: '0.85rem' }}>
            <span className="badge mono">{selectedPublicItem.requestNo}</span>
            <StatusBadge status={selectedPublicItem.status} />
            <VisibilityBadge visibility={selectedPublicItem.visibility} />
          </div>

          <p className="pre" style={{ marginTop: 0 }}>
            {selectedPublicItem.description}
          </p>

          {selectedPublicItem.adminRemarks ? (
            <div className="remarks-box">
              <strong className="small">Admin Remarks</strong>
              <p className="pre small">{selectedPublicItem.adminRemarks}</p>
            </div>
          ) : null}

          <dl className="facts" style={{ marginTop: '1rem' }}>
            <dt>Submitted By</dt>
            <dd>{selectedPublicItem.createdBy?.name || '—'}</dd>
            <dt>Created</dt>
            <dd>{formatDateTime(selectedPublicItem.createdAt)}</dd>
            <dt>Last Updated</dt>
            <dd>{formatDateTime(selectedPublicItem.updatedAt)}</dd>
          </dl>
        </Modal>
      ) : null}
    </div>
  );
}
