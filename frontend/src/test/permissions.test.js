import { describe, expect, it } from 'vitest';
import {
  canDeleteRequest,
  canEditRequest,
  canManageRequest,
  canViewDetailRoute,
  isOwner,
} from '../utils/permissions.js';

const userA = { id: 'u1', role: 'USER' };
const userB = { id: 'u2', role: 'USER' };
const admin = { id: 'a1', role: 'ADMIN' };

const pendingOwnedByA = { id: 'r1', status: 'PENDING', createdBy: { userId: 'u1' } };
const plannedOwnedByA = { id: 'r2', status: 'PLANNED', createdBy: { userId: 'u1' } };

describe('permissions helpers', () => {
  it('identifies request owner accurately', () => {
    expect(isOwner(pendingOwnedByA, userA)).toBe(true);
    expect(isOwner(pendingOwnedByA, userB)).toBe(false);
    expect(isOwner(pendingOwnedByA, null)).toBe(false);
  });

  it('allows detail route only for owner or ADMIN', () => {
    expect(canViewDetailRoute(pendingOwnedByA, userA)).toBe(true);
    expect(canViewDetailRoute(pendingOwnedByA, userB)).toBe(false);
    expect(canViewDetailRoute(pendingOwnedByA, admin)).toBe(true);
  });

  it('allows edit only for owner when status is PENDING', () => {
    expect(canEditRequest(pendingOwnedByA, userA)).toBe(true);
    expect(canEditRequest(plannedOwnedByA, userA)).toBe(false);
    expect(canEditRequest(pendingOwnedByA, userB)).toBe(false);
    expect(canEditRequest(pendingOwnedByA, admin)).toBe(false);
  });

  it('allows delete for owner when PENDING or for ADMIN at any status', () => {
    expect(canDeleteRequest(pendingOwnedByA, userA)).toBe(true);
    expect(canDeleteRequest(plannedOwnedByA, userA)).toBe(false);
    expect(canDeleteRequest(pendingOwnedByA, userB)).toBe(false);
    expect(canDeleteRequest(plannedOwnedByA, admin)).toBe(true);
  });

  it('allows admin management only for ADMIN', () => {
    expect(canManageRequest(admin)).toBe(true);
    expect(canManageRequest(userA)).toBe(false);
  });
});
