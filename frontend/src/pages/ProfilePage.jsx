import { useAuth } from '../auth/AuthContext.jsx';
import { authApi } from '../api/endpoints.js';
import useApi from '../hooks/useApi.js';
import Spinner from '../components/Spinner.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { ActiveBadge, RoleBadge } from '../components/Badges.jsx';
import { formatDateTime } from '../utils/format.js';
import { getStoredExpiresAt } from '../utils/storage.js';

export default function ProfilePage() {
  const { logout } = useAuth();
  const { data: profile, error, loading, reload } = useApi((signal) => authApi.me(signal), []);

  if (loading) return <Spinner label="Loading profile…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const expiresAt = getStoredExpiresAt();

  return (
    <div className="narrow">
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">Account details retrieved from the authentication server.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={reload}>
            Refresh
          </button>
          <button type="button" className="btn btn-danger" onClick={logout}>
            Sign out
          </button>
        </div>
      </div>

      <section className="card">
        <div className="actions" style={{ marginBottom: '0.85rem' }}>
          <RoleBadge role={profile.role} />
          <ActiveBadge active={profile.active} />
        </div>

        <dl className="facts">
          <dt>User ID</dt>
          <dd className="mono">{profile.id}</dd>

          <dt>Full Name</dt>
          <dd>{profile.name}</dd>

          <dt>Email</dt>
          <dd>{profile.email}</dd>

          <dt>Role</dt>
          <dd>{profile.role}</dd>

          <dt>Account Status</dt>
          <dd>{profile.active ? 'Active' : 'Deactivated'}</dd>

          <dt>Last Login</dt>
          <dd>{formatDateTime(profile.lastLoginAt)}</dd>

          <dt>Member Since</dt>
          <dd>{formatDateTime(profile.createdAt)}</dd>

          {expiresAt ? (
            <>
              <dt>Session Expires</dt>
              <dd>{formatDateTime(new Date(expiresAt).toISOString())}</dd>
            </>
          ) : null}
        </dl>
      </section>
    </div>
  );
}
