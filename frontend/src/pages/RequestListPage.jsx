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
import { useToast } from '../components/Toast.jsx';
import { FEATURE_STATUSES, VISIBILITIES, formatDateTime, formatStatus, formatVisibility } from '../utils/format.js';
import { canDeleteRequest, canEditRequest } from '../utils/permissions.js';

export default function RequestListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const navigate = useNavigate();
  const toast = useToast();
  const { get, set, reset } = useUrlFilters();

  const status = get('status', '');
  const visibility = isAdmin ? get('visibility', '') : '';
  const page = Math.max(0, Number.parseInt(get('page', '0'), 10) || 0);
  const size = Math.min(100, Math.max(1, Number.parseInt(get('size', '20'), 10) || 20));

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { data: pageData, error, loading, reload } = useApi(
    (signal) =>
      featureRequestsApi.list(
        {
          status: status || undefined,
          visibility: isAdmin && visibility ? visibility : undefined,
          page,
          size,
        },
        signal,
      ),
    [status, visibility, page, size, isAdmin],
  );

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await featureRequestsApi.remove(deleteTarget.id);
      toast.show(`Deleted "${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.show(err?.message || 'Failed to delete feature request', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const items = pageData?.content || [];
  const hasActiveFilters = Boolean(status || visibility);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{isAdmin ? 'All Feature Requests' : 'My Feature Requests'}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Review, triage, and manage every submitted feature request across all users.'
              : 'Track your submitted requests. Pending requests can be edited or deleted.'}
          </p>
        </div>
        <div className="actions">
          <Link to="/requests/new" className="btn btn-primary">
            + New Request
          </Link>
        </div>
      </div>

      <section className="card">
        <div className="filters">
          <select
            aria-label="Filter by status"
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

          {isAdmin ? (
            <select
              aria-label="Filter by visibility"
              value={visibility}
              onChange={(e) => set('visibility', e.target.value)}
            >
              <option value="">All visibilities</option>
              {VISIBILITIES.map((v) => (
                <option key={v} value={v}>
                  {formatVisibility(v)}
                </option>
              ))}
            </select>
          ) : null}

          {hasActiveFilters ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={reset}>
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !pageData ? (
        <Spinner label="Loading feature requests…" />
      ) : items.length === 0 ? (
        <div className="card empty">
          <h2>No feature requests found</h2>
          <p className="muted">
            {hasActiveFilters
              ? 'No requests match the selected filters.'
              : isAdmin
                ? 'No feature requests have been submitted yet.'
                : 'You have not submitted any feature requests yet.'}
          </p>
          <div className="actions center" style={{ marginTop: '1rem' }}>
            {hasActiveFilters ? (
              <button type="button" className="btn btn-ghost" onClick={reset}>
                Reset filters
              </button>
            ) : null}
            <Link to="/requests/new" className="btn btn-primary">
              Submit Feature Request
            </Link>
          </div>
        </div>
      ) : (
        <section className={`card table-card${loading ? ' is-loading' : ''}`}>
          <div className="desktop-table">
            <table className="table clickable">
              <thead>
                <tr>
                  <th>Request #</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  {isAdmin ? <th>Submitted By</th> : null}
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => navigate(`/requests/${item.id}`)}
                  >
                    <td className="mono nowrap">{item.requestNo}</td>
                    <td>
                      <div className="table-title">{item.title}</div>
                      {item.adminRemarks ? (
                        <div className="table-sub">Admin note: {item.adminRemarks}</div>
                      ) : null}
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <VisibilityBadge visibility={item.visibility} />
                    </td>
                    {isAdmin ? (
                      <td>
                        <div>{item.createdBy?.name || '—'}</div>
                        <div className="table-sub">{item.createdBy?.email || ''}</div>
                      </td>
                    ) : null}
                    <td className="nowrap small muted">{formatDateTime(item.createdAt)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="actions">
                        <Link to={`/requests/${item.id}`} className="btn btn-ghost btn-small">
                          View
                        </Link>
                        {canEditRequest(item, user) ? (
                          <Link to={`/requests/${item.id}/edit`} className="btn btn-ghost btn-small">
                            Edit
                          </Link>
                        ) : null}
                        {canDeleteRequest(item, user) ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-small danger"
                            onClick={() => setDeleteTarget(item)}
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards" style={{ padding: '0.85rem' }}>
            {items.map((item) => (
              <article key={item.id} className="card" style={{ marginBottom: 0 }}>
                <div className="actions" style={{ justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <span className="mono small muted">{item.requestNo}</span>
                  <div className="actions">
                    <StatusBadge status={item.status} />
                    <VisibilityBadge visibility={item.visibility} />
                  </div>
                </div>
                <Link to={`/requests/${item.id}`} className="table-title" style={{ display: 'block', marginBottom: '0.35rem' }}>
                  {item.title}
                </Link>
                <div className="small muted" style={{ marginBottom: '0.65rem' }}>
                  {isAdmin && item.createdBy?.name ? `${item.createdBy.name} · ` : ''}
                  {formatDateTime(item.createdAt)}
                </div>
                <div className="actions">
                  <Link to={`/requests/${item.id}`} className="btn btn-ghost btn-small">
                    View
                  </Link>
                  {canEditRequest(item, user) ? (
                    <Link to={`/requests/${item.id}/edit`} className="btn btn-ghost btn-small">
                      Edit
                    </Link>
                  ) : null}
                  {canDeleteRequest(item, user) ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-small danger"
                      onClick={() => setDeleteTarget(item)}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>

          <Pagination
            pageData={pageData}
            size={size}
            onPageChange={(nextPage) => set('page', nextPage)}
            onSizeChange={(nextSize) => set('size', nextSize)}
          />
        </section>
      )}

      {deleteTarget ? (
        <Modal
          title="Delete Feature Request"
          onClose={() => !deleting && setDeleteTarget(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting…' : 'Delete Request'}
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            Are you sure you want to permanently delete{' '}
            <strong>{deleteTarget.title}</strong> (<span className="mono">{deleteTarget.requestNo}</span>)?
          </p>
          <p className="muted small" style={{ marginBottom: 0 }}>
            This action cannot be undone.
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
