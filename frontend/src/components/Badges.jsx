import { formatStatus, formatVisibility, titleCase } from '../utils/format.js';

export function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`badge status-${status.toLowerCase()}`}>
      {formatStatus(status)}
    </span>
  );
}

export function VisibilityBadge({ visibility }) {
  if (!visibility) return null;
  return (
    <span className={`badge visibility-${visibility.toLowerCase()}`}>
      {formatVisibility(visibility)}
    </span>
  );
}

export function RoleBadge({ role }) {
  if (!role) return null;
  return (
    <span className={`role-chip role-${role.toLowerCase()}`}>
      {titleCase(role)}
    </span>
  );
}

export function ActiveBadge({ active }) {
  return (
    <span className={`badge ${active ? 'active-yes' : 'active-no'}`}>
      {active ? 'Active' : 'Deactivated'}
    </span>
  );
}
