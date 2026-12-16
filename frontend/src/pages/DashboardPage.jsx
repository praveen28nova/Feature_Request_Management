import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { featureRequestsApi, usersApi } from '../api/endpoints.js';
import useApi from '../hooks/useApi.js';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { StatusBadge, VisibilityBadge } from '../components/Badges.jsx';
import { FEATURE_STATUSES, formatDateTime, formatStatus } from '../utils/format.js';

export default function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const { data, error, loading, reload } = useApi(async (signal) => {
    const [recentRes, publicRes, ...statusResults] = await Promise.all([
      featureRequestsApi.list({ page: 0, size: 5 }, signal),
      featureRequestsApi.listPublic({ page: 0, size: 5 }, signal),
      ...FEATURE_STATUSES.map((status) =>
        featureRequestsApi.list({ status, page: 0, size: 1 }, signal),
      ),
    ]);

    const statusCounts = {};
    FEATURE_STATUSES.forEach((status, index) => {
      statusCounts[status] = statusResults[index]?.data?.totalElements ?? 0;
    });

    let adminExtras = null;
    if (isAdmin) {
      const [hiddenRes, usersRes] = await Promise.all([
        featureRequestsApi.list({ visibility: 'HIDDEN', page: 0, size: 1 }, signal),
        usersApi.list(signal),
      ]);
      const usersList = Array.isArray(usersRes?.data) ? usersRes.data : [];
      adminExtras = {
        hiddenTotal: hiddenRes?.data?.totalElements ?? 0,
        usersTotal: usersList.length,
        activeUsers: usersList.filter((u) => u.active).length,
      };
    }

    return {
      data: {
        totalRequests: recentRes?.data?.totalElements ?? 0,
        recentRequests: recentRes?.data?.content || [],
        publicTotal: publicRes?.data?.totalElements ?? 0,
        recentPublic: publicRes?.data?.content || [],
        statusCounts,
        adminExtras,
      },
    };
  }, [isAdmin, user?.id]);

  if (loading) return <Spinner label="Loading dashboard…" />;
  if (error) return <ErrorState error={error} onRetry={reload} backTo={null} />;

  const maxStatusCount = Math.max(1, ...Object.values(data.statusCounts));

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Welcome back, {user?.name}</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'System-wide feature request activity and user overview.'
              : 'Track your submitted feature requests and browse the public roadmap.'}
          </p>
        </div>
        <div className="actions">
          <Link to="/requests/new" className="btn btn-primary">
            + Submit Feature Request
          </Link>
          <Link to="/public-board" className="btn btn-ghost">
            Public Board
          </Link>
        </div>
      </div>

      <section className="tiles" aria-label="Summary metrics">
        <Link className="tile-link" to="/requests">
          <div className="card tile">
            <div className="tile-value">{data.totalRequests}</div>
            <div className="tile-label">{isAdmin ? 'Total Requests' : 'My Submitted Requests'}</div>
          </div>
        </Link>

        <Link className="tile-link" to="/requests?status=PENDING">
          <div className="card tile">
            <div className="tile-value">{data.statusCounts.PENDING ?? 0}</div>
            <div className="tile-label">Pending Review</div>
          </div>
        </Link>

        <Link className="tile-link" to="/requests?status=IN_PROGRESS">
          <div className="card tile">
            <div className="tile-value">{data.statusCounts.IN_PROGRESS ?? 0}</div>
            <div className="tile-label">In Progress</div>
          </div>
        </Link>

        <Link className="tile-link" to="/public-board">
          <div className="card tile">
            <div className="tile-value">{data.publicTotal}</div>
            <div className="tile-label">Public Requests</div>
          </div>
        </Link>

        {isAdmin && data.adminExtras ? (
          <>
            <Link className="tile-link" to="/requests?visibility=HIDDEN">
              <div className="card tile">
                <div className="tile-value">{data.adminExtras.hiddenTotal}</div>
                <div className="tile-label">Hidden Requests</div>
              </div>
            </Link>
            <Link className="tile-link" to="/admin/users">
              <div className="card tile">
                <div className="tile-value">
                  {data.adminExtras.activeUsers}/{data.adminExtras.usersTotal}
                </div>
                <div className="tile-label">Active Users</div>
              </div>
            </Link>
          </>
        ) : null}
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="page-head" style={{ marginBottom: '0.6rem' }}>
            <h2>{isAdmin ? 'All Requests by Status' : 'My Requests by Status'}</h2>
            <Link to="/requests" className="small">
              View all →
            </Link>
          </div>
          {FEATURE_STATUSES.map((status) => {
            const count = data.statusCounts[status] ?? 0;
            const widthPct = count === 0 ? 0 : Math.max(4, Math.round((count / maxStatusCount) * 100));
            return (
              <Link key={status} className="bar-row" to={`/requests?status=${status}`}>
                <span className="bar-label">{formatStatus(status)}</span>
                <span className="bar-track">
                  <span
                    className={`bar-fill status-${status.toLowerCase()}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </span>
                <span className="bar-value">{count}</span>
              </Link>
            );
          })}
        </section>

        <section className="card">
          <div className="page-head" style={{ marginBottom: '0.6rem' }}>
            <h2>{isAdmin ? 'Recent Submissions' : 'My Recent Submissions'}</h2>
            <Link to="/requests" className="small">
              Manage →
            </Link>
          </div>

          {data.recentRequests.length === 0 ? (
            <div className="empty" style={{ padding: '1.5rem 0.5rem' }}>
              <p className="muted" style={{ marginBottom: '0.85rem' }}>
                {isAdmin ? 'No feature requests have been submitted yet.' : 'You have not submitted any feature requests yet.'}
              </p>
              <Link to="/requests/new" className="btn btn-primary btn-small">
                Submit your first request
              </Link>
            </div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {data.recentRequests.map((req) => (
                <li
                  key={req.id}
                  style={{
                    padding: '0.65rem 0',
                    borderBottom: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/requests/${req.id}`} className="table-title" style={{ display: 'block' }}>
                      {req.title}
                    </Link>
                    <div className="small muted">
                      <span className="mono">{req.requestNo}</span> · {formatDateTime(req.createdAt)}
                    </div>
                  </div>
                  <div className="actions" style={{ flexShrink: 0 }}>
                    <StatusBadge status={req.status} />
                    {isAdmin ? <VisibilityBadge visibility={req.visibility} /> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
