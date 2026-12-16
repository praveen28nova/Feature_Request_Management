const TOKEN_KEY = 'fr_auth_token';
const EXPIRES_AT_KEY = 'fr_auth_expires_at';

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const expiresAtRaw = localStorage.getItem(EXPIRES_AT_KEY);
    if (expiresAtRaw) {
      const expiresAt = Number(expiresAtRaw);
      if (!Number.isNaN(expiresAt) && Date.now() >= expiresAt) {
        clearStoredAuth();
        return null;
      }
    }
    return token;
  } catch {
    return null;
  }
}

export function getStoredExpiresAt() {
  try {
    const raw = localStorage.getItem(EXPIRES_AT_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  } catch {
    return null;
  }
}

export function setStoredAuth(token, expiresInMs) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      if (typeof expiresInMs === 'number' && expiresInMs > 0) {
        localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + expiresInMs));
      } else {
        localStorage.removeItem(EXPIRES_AT_KEY);
      }
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_AT_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}
