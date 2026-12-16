import { useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { usersApi } from '../../api/endpoints.js';
import useApi from '../../hooks/useApi.js';
import Spinner from '../../components/Spinner.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Modal from '../../components/Modal.jsx';
import { ActiveBadge, RoleBadge } from '../../components/Badges.jsx';
import { useToast } from '../../components/Toast.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const { data: usersList, error, loading, reload, setData } = useApi(
    (signal) => usersApi.list(signal),
    [],
  );

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  const [inspectTarget, setInspectTarget] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const filteredUsers = useMemo(() => {
    const all = Array.isArray(usersList) ? usersList : [];
    const q = search.trim().toLowerCase();

    return all.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (activeFilter === 'active' && !u.active) return false;
      if (activeFilter === 'inactive' && u.active) return false;
      if (q) {
        const matchName = u.name?.toLowerCase().includes(q);
        const matchEmail = u.email?.toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [usersList, search, roleFilter, activeFilter]);

  async function handleInspect(userId) {
    setInspectLoading(true);
    setInspectTarget({ loading: true });
    try {
      const res = await usersApi.get(userId);
      setInspectTarget(res.data);
    } catch (err) {
      setInspectTarget(null);
      toast.show(err?.message || 'Could not load user details', 'error');
    } finally {
      setInspectLoading(false);
    }
  }

  async function handleConfirmToggle() {
    if (!toggleTarget || toggling) return;
    setToggling(true);
    const nextActive = !toggleTarget.active;
    try {
      const res = await usersApi.setActive(toggleTarget.id, nextActive);
      const updated = res.data;
      setData((usersList || []).map((u) => (u.id === updated.id ? updated : u)));
      toast.show(
        `${updated.name} is now ${updated.active ? 'active' : 'deactivated'}.`,
        'success',
      );
      setToggleTarget(null);
    } catch (err) {
      toast.show(err?.message || 'Failed to update user status', 'error');
    } finally {
      setToggling(false);
    }
  }

  if (loading && !usersList) return <Spinner label="Loading users…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const hasFilters = Boolean(search || roleFilter || activeFilter);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>User Management</h1>
          <p className="page-subtitle">
            View registered accounts and activate or deactivate user access.
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          Refresh
        </button>
      </div>

      <section className="card">
        <div className="filters">
          <input
            type="search"
            className="grow"
            aria-label="Filter users by name or email"
            placeholder="Filter by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All roles</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <select
            aria-label="Filter by account status"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
          {hasFilters ? (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => {
                setSearch('');
                setRoleFilter('');
                setActiveFilter('');
              }}
            >
              Reset
            </button>
          ) : null}
        </div>
      </section>

      {filteredUsers.length === 0 ? (
        <div className="card empty">
          <h2>No matching users</h2>
          <p className="muted">Try adjusting or clearing your filter criteria.</p>
        </div>
      ) : (
        <section className="card table-card">
          <div className="desktop-table">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="table-title">
                        {u.name}
                        {u.id === currentUser?.id ? (
                          <span className="muted small"> (you)</span>
                        ) : null}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <RoleBadge role={u.role} />
                    </td>
                    <td>
                      <ActiveBadge active={u.active} />
                    </td>
                    <td className="small muted nowrap">{formatDateTime(u.lastLoginAt)}</td>
                    <td>
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-small"
                          onClick={() => handleInspect(u.id)}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          className={`btn btn-small ${u.active ? 'btn-ghost danger' : 'btn-success'}`}
                          onClick={() => setToggleTarget(u)}
                        >
                          {u.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards" style={{ padding: '0.85rem' }}>
            {filteredUsers.map((u) => (
              <article key={u.id} className="card" style={{ marginBottom: 0 }}>
                <div className="actions" style={{ justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                  <strong>{u.name}</strong>
                  <div className="actions">
                    <RoleBadge role={u.role} />
                    <ActiveBadge active={u.active} />
                  </div>
                </div>
                <div className="small muted" style={{ marginBottom: '0.6rem' }}>
                  {u.email} · Last login: {formatDateTime(u.lastLoginAt)}
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => handleInspect(u.id)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className={`btn btn-small ${u.active ? 'btn-ghost danger' : 'btn-success'}`}
                    onClick={() => setToggleTarget(u)}
                  >
                    {u.active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="pagination muted small">
            Showing {filteredUsers.length} of {(usersList || []).length} user(s)
          </div>
        </section>
      )}

      {inspectTarget ? (
        <Modal
          title="User Details"
          onClose={() => !inspectLoading && setInspectTarget(null)}
          footer={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setInspectTarget(null)}
            >
              Close
            </button>
          }
        >
          {inspectLoading || inspectTarget.loading ? (
            <Spinner label="Fetching user record…" />
          ) : (
            <dl className="facts" style={{ marginTop: 0 }}>
              <dt>User ID</dt>
              <dd className="mono">{inspectTarget.id}</dd>
              <dt>Name</dt>
              <dd>{inspectTarget.name}</dd>
              <dt>Email</dt>
              <dd>{inspectTarget.email}</dd>
              <dt>Role</dt>
              <dd>
                <RoleBadge role={inspectTarget.role} />
              </dd>
              <dt>Status</dt>
              <dd>
                <ActiveBadge active={inspectTarget.active} />
              </dd>
              <dt>Last Login</dt>
              <dd>{formatDateTime(inspectTarget.lastLoginAt)}</dd>
              <dt>Created At</dt>
              <dd>{formatDateTime(inspectTarget.createdAt)}</dd>
            </dl>
          )}
        </Modal>
      ) : null}

      {toggleTarget ? (
        <Modal
          title={toggleTarget.active ? 'Deactivate User' : 'Activate User'}
          onClose={() => !toggling && setToggleTarget(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={toggling}
                onClick={() => setToggleTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${toggleTarget.active ? 'btn-danger' : 'btn-success'}`}
                disabled={toggling}
                onClick={handleConfirmToggle}
              >
                {toggling
                  ? 'Updating…'
                  : toggleTarget.active
                    ? 'Confirm Deactivate'
                    : 'Confirm Activate'}
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            Are you sure you want to{' '}
            <strong>{toggleTarget.active ? 'deactivate' : 'activate'}</strong>{' '}
            <strong>{toggleTarget.name}</strong> ({toggleTarget.email})?
          </p>
          {toggleTarget.active ? (
            <p className="muted small" style={{ marginBottom: 0 }}>
              Deactivated users cannot log in and existing JWT requests will be rejected with 401.
            </p>
          ) : null}
          {toggleTarget.id === currentUser?.id && toggleTarget.active ? (
            <div className="alert alert-warn" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
              Warning: You are deactivating your own admin account.
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}
