import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { RoleBadge } from './Badges.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';

const NAV_BY_ROLE = {
  USER: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/requests', label: 'My Requests' },
    { to: '/public-board', label: 'Public Board' },
    { to: '/requests/new', label: 'Submit Request' },
    { to: '/profile', label: 'My Profile' },
  ],
  ADMIN: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/requests', label: 'All Requests' },
    { to: '/requests?status=PENDING', label: 'Pending Review' },
    { to: '/public-board', label: 'Public Board' },
    { to: '/requests/new', label: 'Submit Request' },
    { to: '/admin/users', label: 'Users' },
    { to: '/profile', label: 'My Profile' },
  ],
};

const NAV_QUERIES = new Set(
  Object.values(NAV_BY_ROLE)
    .flat()
    .filter((item) => item.to.includes('?'))
    .map((item) => `?${item.to.split('?')[1]}`),
);

function isNavActive(item, location) {
  const [path, query = ''] = item.to.split('?');
  if (item.end) return location.pathname === path;
  if (query) return location.pathname === path && location.search === `?${query}`;
  return location.pathname === path && (location.search === '' || !NAV_QUERIES.has(location.search));
}

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [openSidebarRoute, setOpenSidebarRoute] = useState(null);
  const [openMenuRoute, setOpenMenuRoute] = useState(null);
  const menuRef = useRef(null);

  const sidebarOpen = openSidebarRoute === routeKey;
  const menuOpen = openMenuRoute === routeKey;
  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.USER;

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuRoute(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenSidebarRoute(null);
        setOpenMenuRoute(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  return (
    <div className="shell">
      {sidebarOpen ? (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setOpenSidebarRoute(null)}
        />
      ) : null}

      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <Link to="/" className="brand">
            Feature<span>Pulse</span>
          </Link>
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-label="Close navigation menu"
            onClick={() => setOpenSidebarRoute(null)}
          >
            ×
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className={`sidebar-link${isNavActive(item, location) ? ' active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div className="avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="muted small">{user?.email}</div>
            </div>
          </div>
          <div className="sidebar-role-row">
            <RoleBadge role={user?.role} />
            <button type="button" className="btn btn-ghost btn-small" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-small mobile-only"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              onClick={() => setOpenSidebarRoute(routeKey)}
            >
              Menu
            </button>
            <Breadcrumbs />
          </div>

          <div className="topbar-right" ref={menuRef}>
            <Link to="/requests/new" className="btn btn-primary btn-small hide-xs">
              + New Request
            </Link>
            <button
              type="button"
              className="profile-trigger"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              onClick={() => setOpenMenuRoute((prev) => (prev === routeKey ? null : routeKey))}
            >
              <span className="avatar avatar-sm">{initials}</span>
              <span className="who-name">{user?.name}</span>
              <RoleBadge role={user?.role} />
            </button>

            {menuOpen ? (
              <div className="profile-menu" role="menu">
                <div className="profile-menu-head">
                  <strong>{user?.name}</strong>
                  <span className="muted small">{user?.email}</span>
                </div>
                <Link to="/profile" className="profile-menu-item" role="menuitem">
                  My Profile
                </Link>
                <Link to="/requests" className="profile-menu-item" role="menuitem">
                  {user?.role === 'ADMIN' ? 'All Requests' : 'My Requests'}
                </Link>
                <button
                  type="button"
                  className="profile-menu-item danger"
                  role="menuitem"
                  onClick={logout}
                >
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
