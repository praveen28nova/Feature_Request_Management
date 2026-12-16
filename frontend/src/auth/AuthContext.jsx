import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/endpoints.js';
import { setSessionExpiredHandler } from '../api/client.js';
import { clearStoredAuth, getStoredToken, setStoredAuth } from '../utils/storage.js';
import { useToast } from '../components/Toast.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const navigate = useNavigate();
  const toast = useToast();
  const handlingExpiryRef = useRef(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      return;
    }

    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then((res) => {
        setUser(res.data);
      })
      .catch((err) => {
        if (err?.name !== 'CanceledError') {
          clearStoredAuth();
          setUser(null);
        }
      })
      .finally(() => {
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    setSessionExpiredHandler((message) => {
      if (handlingExpiryRef.current) return;
      handlingExpiryRef.current = true;
      clearStoredAuth();
      setUser(null);
      toast.show(message || 'Your session has expired. Please sign in again.', 'error');
      navigate('/login', { replace: true });
      setTimeout(() => {
        handlingExpiryRef.current = false;
      }, 500);
    });
  }, [navigate, toast]);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    const { token, expiresInMs, user: loggedInUser } = res.data;
    setStoredAuth(token, expiresInMs);
    setUser(loggedInUser);
    return res;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await authApi.register({ name, email, password });
    const { token, expiresInMs, user: registeredUser } = res.data;
    setStoredAuth(token, expiresInMs);
    setUser(registeredUser);
    return res;
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await authApi.me();
    setUser(res.data);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
    toast.show('Signed out successfully.', 'success');
    navigate('/login', { replace: true });
  }, [navigate, toast]);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      refreshUser,
      logout,
      hasRole: (...roles) => Boolean(user && roles.includes(user.role)),
    }),
    [user, loading, login, register, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
