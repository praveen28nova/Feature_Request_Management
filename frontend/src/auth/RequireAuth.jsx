import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Spinner from '../components/Spinner.jsx';
import UnauthorizedPage from '../pages/UnauthorizedPage.jsx';

/**
 * Guards authenticated routes and role-restricted pages.
 * Backend Spring Security + @PreAuthorize remain authoritative.
 */
export default function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Verifying your session…" />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <UnauthorizedPage requiredRoles={roles} />;
  }

  return children;
}
