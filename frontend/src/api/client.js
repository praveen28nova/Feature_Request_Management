import axios from 'axios';
import { getStoredToken } from '../utils/storage.js';

/**
 * Normalized API error matching backend ApiErrorResponse:
 * { success: false, message, status, path, timestamp, fieldErrors: { field: "message" } }
 */
export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrorsMap = fieldErrors && typeof fieldErrors === 'object' ? fieldErrors : {};
  }

  fieldErrors() {
    return this.fieldErrorsMap;
  }
}

const rawBaseUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api';
const trimmedBaseUrl = rawBaseUrl.replace(/\/+$/, '');
const baseURL =
  /^https?:\/\//i.test(trimmedBaseUrl) && !trimmedBaseUrl.endsWith('/api')
    ? `${trimmedBaseUrl}/api`
    : trimmedBaseUrl;

const api = axios.create({
  baseURL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let onSessionExpired = () => {};
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register'];

api.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (!payload || typeof payload !== 'object' || payload.success !== true) {
      return Promise.reject(new ApiError('Malformed response received from server', response.status || 500));
    }
    return payload;
  },
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status ?? 0;
    const body = error.response?.data;

    let message;
    if (body && typeof body === 'object' && body.message) {
      message = body.message;
    } else if (error.code === 'ECONNABORTED') {
      message = 'Request timed out. Please try again.';
    } else if (status === 0) {
      message = 'Cannot reach the server. Please verify the backend is running.';
    } else {
      message = `Request failed with status ${status}`;
    }

    const fieldErrors = body && typeof body === 'object' ? body.fieldErrors : {};
    const apiError = new ApiError(message, status, fieldErrors);

    const requestUrl = error.config?.url || '';
    const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => requestUrl.startsWith(path));
    const isBootstrapMe = requestUrl === '/auth/me';

    if (status === 401 && !isPublicAuth && !isBootstrapMe) {
      onSessionExpired(message);
    }

    return Promise.reject(apiError);
  },
);

export default api;
