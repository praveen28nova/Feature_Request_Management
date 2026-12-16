export const FEATURE_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
];

export const VISIBILITIES = ['PUBLIC', 'HIDDEN'];

export const ROLES = ['USER', 'ADMIN'];

export const STATUS_LABELS = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under Review',
  PLANNED: 'Planned',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
};

export const VISIBILITY_LABELS = {
  PUBLIC: 'Public',
  HIDDEN: 'Hidden',
};

export function formatStatus(status) {
  return STATUS_LABELS[status] || titleCase(status);
}

export function formatVisibility(visibility) {
  return VISIBILITY_LABELS[visibility] || titleCase(visibility);
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function relativeTime(iso) {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMs = ts - Date.now();
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60000);
  if (minutes < 1) return 'just now';
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  const text = days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  return diffMs >= 0 ? `in ${text}` : `${text} ago`;
}

export function titleCase(value) {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
