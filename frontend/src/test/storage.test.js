import { describe, expect, it, vi } from 'vitest';
import {
  clearStoredAuth,
  getStoredExpiresAt,
  getStoredToken,
  setStoredAuth,
} from '../utils/storage.js';

describe('auth token storage', () => {
  it('stores and retrieves valid token and expiry timestamp', () => {
    setStoredAuth('jwt-abc-123', 60_000);
    expect(getStoredToken()).toBe('jwt-abc-123');
    expect(getStoredExpiresAt()).toBeGreaterThan(Date.now());
  });

  it('clears token automatically once expired', () => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1_000_000);
    setStoredAuth('jwt-short', 5_000);
    nowSpy.mockReturnValue(1_006_000);

    expect(getStoredToken()).toBeNull();
    expect(getStoredExpiresAt()).toBeNull();
    nowSpy.mockRestore();
  });

  it('removes stored token and expiry on clearStoredAuth', () => {
    setStoredAuth('jwt-abc-123', 60_000);
    clearStoredAuth();
    expect(getStoredToken()).toBeNull();
    expect(getStoredExpiresAt()).toBeNull();
  });
});
