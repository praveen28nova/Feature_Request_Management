/**
 * Mirrors backend permission rules from FeatureRequestService.java for UI action visibility.
 * The Spring Boot backend remains the authoritative enforcement layer on every request.
 */
export function isOwner(request, user) {
  if (!request || !user) return false;
  return request.createdBy?.userId === user.id;
}

export function canViewDetailRoute(request, user) {
  if (!request || !user) return false;
  return user.role === 'ADMIN' || isOwner(request, user);
}

export function canEditRequest(request, user) {
  if (!request || !user) return false;
  return isOwner(request, user) && request.status === 'PENDING';
}

export function canDeleteRequest(request, user) {
  if (!request || !user) return false;
  if (user.role === 'ADMIN') return true;
  return isOwner(request, user) && request.status === 'PENDING';
}

export function canManageRequest(user) {
  return user?.role === 'ADMIN';
}
