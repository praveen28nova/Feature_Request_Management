import { beforeEach, describe, expect, it, vi } from 'vitest';
import api, { ApiError, setSessionExpiredHandler } from '../api/client.js';
import { clearStoredAuth, setStoredAuth } from '../utils/storage.js';

describe('API client interceptors', () => {
  beforeEach(() => {
    clearStoredAuth();
    setSessionExpiredHandler(() => {});
  });

  it('attaches Bearer token from storage in request interceptor', async () => {
    setStoredAuth('my-jwt-token', 60_000);
    const requestHandler = api.interceptors.request.handlers[0].fulfilled;
    const config = await requestHandler({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer my-jwt-token');
  });

  it('unwraps valid ApiResponse envelope', () => {
    const responseHandler = api.interceptors.response.handlers[0].fulfilled;
    const envelope = { success: true, message: 'OK', data: { id: '1' }, timestamp: '2026-12-16T00:00:00Z' };
    expect(responseHandler({ data: envelope, status: 200 })).toEqual(envelope);
  });

  it('rejects malformed response envelopes as ApiError', async () => {
    const responseHandler = api.interceptors.response.handlers[0].fulfilled;
    await expect(responseHandler({ data: { unexpected: true }, status: 200 })).rejects.toBeInstanceOf(ApiError);
  });

  it('maps 400 validation errors with fieldErrors and triggers session expiry only on protected 401s', async () => {
    const expiredSpy = vi.fn();
    setSessionExpiredHandler(expiredSpy);
    const errorHandler = api.interceptors.response.handlers[0].rejected;

    await expect(
      errorHandler({
        config: { url: '/feature-requests' },
        response: {
          status: 400,
          data: {
            success: false,
            message: 'Validation failed',
            status: 400,
            fieldErrors: { title: 'Title is required' },
          },
        },
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: 'Validation failed',
    });

    expect(expiredSpy).not.toHaveBeenCalled();

    await expect(
      errorHandler({
        config: { url: '/auth/login' },
        response: {
          status: 401,
          data: { success: false, message: 'Invalid email or password', status: 401, fieldErrors: {} },
        },
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(expiredSpy).not.toHaveBeenCalled();

    await expect(
      errorHandler({
        config: { url: '/feature-requests' },
        response: {
          status: 401,
          data: { success: false, message: 'Authentication required or token is invalid', status: 401, fieldErrors: {} },
        },
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(expiredSpy).toHaveBeenCalledWith('Authentication required or token is invalid');
  });
});
