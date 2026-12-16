import { Link, useLocation } from 'react-router-dom';

function buildCrumbs(pathname) {
  if (pathname === '/') {
    return [{ label: 'Dashboard', to: null }];
  }

  const segments = pathname.split('/').filter(Boolean);
  const crumbs = [{ label: 'Dashboard', to: '/' }];

  if (segments[0] === 'requests') {
    crumbs.push({ label: 'Requests', to: segments.length > 1 ? '/requests' : null });
    if (segments[1] === 'new') {
      crumbs.push({ label: 'New Request', to: null });
    } else if (segments[1]) {
      const idLabel = segments[1].length > 10 ? `#${segments[1].slice(-6)}` : segments[1];
      crumbs.push({ label: `Request ${idLabel}`, to: segments[2] ? `/requests/${segments[1]}` : null });
      if (segments[2] === 'edit') {
        crumbs.push({ label: 'Edit', to: null });
      }
    }
    return crumbs;
  }

  if (segments[0] === 'public-board') {
    crumbs.push({ label: 'Public Board', to: null });
    return crumbs;
  }

  if (segments[0] === 'profile') {
    crumbs.push({ label: 'My Profile', to: null });
    return crumbs;
  }

  if (segments[0] === 'admin' && segments[1] === 'users') {
    crumbs.push({ label: 'Admin', to: null });
    crumbs.push({ label: 'User Management', to: null });
    return crumbs;
  }

  crumbs.push({ label: 'Page', to: null });
  return crumbs;
}

export default function Breadcrumbs() {
  const { pathname } = useLocation();
  const crumbs = buildCrumbs(pathname);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {crumbs.map((crumb, idx) => (
        <span key={`${crumb.label}-${idx}`} className="crumb-item">
          {idx > 0 ? <span className="crumb-sep" aria-hidden="true">/</span> : null}
          {crumb.to ? (
            <Link to={crumb.to}>{crumb.label}</Link>
          ) : (
            <span className="crumb-current">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
