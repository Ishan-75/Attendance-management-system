import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

// Renew silently when less than 75% of lifetime remains (or within 24h), checking at least every 6h.
// Clamped well below setTimeout's 32-bit signed int max (~24.8 days).
const MAX_TIMER_MS = 6 * 60 * 60 * 1000;
const MIN_TIMER_MS = 60 * 1000;
const RENEW_WINDOW_RATIO = 0.75;

function parseJwtPayload(jwt) {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function shouldRenewToken(jwt) {
  const payload = parseJwtPayload(jwt);
  if (!payload || typeof payload.exp !== 'number') return true;
  const nowSec = Date.now() / 1000;
  const remainingSec = payload.exp - nowSec;
  if (remainingSec <= 0) return false;
  if (typeof payload.iat === 'number' && payload.exp > payload.iat) {
    const totalSec = payload.exp - payload.iat;
    return remainingSec < totalSec * RENEW_WINDOW_RATIO;
  }
  return remainingSec < 24 * 60 * 60;
}

function getNextCheckDelayMs(jwt) {
  const payload = parseJwtPayload(jwt);
  if (!payload || typeof payload.exp !== 'number') return MIN_TIMER_MS;
  const remainingMs = payload.exp * 1000 - Date.now();
  if (remainingMs <= 0) return MIN_TIMER_MS;
  return Math.min(MAX_TIMER_MS, Math.max(MIN_TIMER_MS, Math.floor(remainingMs * 0.25)));
}

function readStoredUser() {
  try {
    const saved = localStorage.getItem('user_info');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);

  const renewalTimerRef = useRef(null);
  const refreshingRef = useRef(false);
  const activeTokenRef = useRef(token);
  const loggedOutRef = useRef(false);

  useEffect(() => {
    activeTokenRef.current = token;
  }, [token]);

  const clearRenewalTimer = useCallback(() => {
    if (renewalTimerRef.current) {
      clearTimeout(renewalTimerRef.current);
      renewalTimerRef.current = null;
    }
  }, []);

  const clearSession = useCallback(() => {
    clearRenewalTimer();
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_info');
    activeTokenRef.current = null;
    setToken(null);
    setUser(null);
  }, [clearRenewalTimer]);

  const logout = useCallback(async () => {
    loggedOutRef.current = true;
    clearRenewalTimer();
    try {
      await authApi.logout();
    } catch {
      // ignore network errors during logout
    } finally {
      clearSession();
    }
  }, [clearRenewalTimer, clearSession]);

  const renewTokenSilently = useCallback(async () => {
    const current = activeTokenRef.current || localStorage.getItem('access_token');
    if (!current || loggedOutRef.current || refreshingRef.current) return false;

    refreshingRef.current = true;
    try {
      const res = await authApi.refreshToken();
      if (loggedOutRef.current) return false;
      if (res.success && res.data?.access_token) {
        const { access_token: nextToken, user: userData } = res.data;
        localStorage.setItem('access_token', nextToken);
        activeTokenRef.current = nextToken;
        setToken(nextToken);
        if (userData) {
          localStorage.setItem('user_info', JSON.stringify(userData));
          setUser(userData);
        }
        return true;
      }
      return false;
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        clearSession();
      }
      // Keep session intact on transient network/5xx errors; timer/visibility will retry.
      return false;
    } finally {
      refreshingRef.current = false;
    }
  }, [clearSession]);

  // Initial session validation on mount (runs once; silent renewals don't re-trigger loading spinner)
  useEffect(() => {
    let cancelled = false;
    const initAuth = async () => {
      const initialToken = localStorage.getItem('access_token');
      if (initialToken) {
        loggedOutRef.current = false;
        try {
          const res = await authApi.getMe();
          if (!cancelled && res.success && res.data) {
            setUser(res.data);
            localStorage.setItem('user_info', JSON.stringify(res.data));
            if (shouldRenewToken(initialToken)) {
              await renewTokenSilently();
            }
          }
        } catch (err) {
          const status = err?.response?.status;
          if (!cancelled && (status === 401 || status === 403)) {
            clearSession();
          }
        }
      }
      if (!cancelled) {
        setLoading(false);
      }
    };

    initAuth();
    return () => {
      cancelled = true;
    };
  }, [renewTokenSilently, clearSession]);

  // Schedule continuous internal silent renewal until explicit logout
  useEffect(() => {
    clearRenewalTimer();
    if (!token || loggedOutRef.current) return;

    const scheduleNext = (jwt) => {
      clearRenewalTimer();
      const delay = getNextCheckDelayMs(jwt);
      renewalTimerRef.current = setTimeout(async () => {
        if (loggedOutRef.current) return;
        const latest = activeTokenRef.current || localStorage.getItem('access_token');
        if (!latest) return;
        if (shouldRenewToken(latest)) {
          await renewTokenSilently();
        }
        if (!loggedOutRef.current && activeTokenRef.current) {
          scheduleNext(activeTokenRef.current);
        }
      }, delay);
    };

    scheduleNext(token);

    const handleWake = () => {
      if (document.visibilityState === 'hidden' || loggedOutRef.current) return;
      const latest = activeTokenRef.current || localStorage.getItem('access_token');
      if (latest && shouldRenewToken(latest)) {
        renewTokenSilently();
      }
    };

    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('online', handleWake);

    return () => {
      clearRenewalTimer();
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('online', handleWake);
    };
  }, [token, clearRenewalTimer, renewTokenSilently]);

  const login = async (username_or_email, password) => {
    const res = await authApi.login(username_or_email, password);
    if (res.success && res.data) {
      const { access_token, user: userData } = res.data;
      loggedOutRef.current = false;
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('user_info', JSON.stringify(userData));
      activeTokenRef.current = access_token;
      setToken(access_token);
      setUser(userData);
      return userData;
    }
    throw new Error(res.message || 'Login failed');
  };

  const refreshUser = async () => {
    const current = activeTokenRef.current || localStorage.getItem('access_token');
    if (current) {
      const res = await authApi.getMe();
      if (res.success && res.data) {
        setUser(res.data);
        localStorage.setItem('user_info', JSON.stringify(res.data));
      }
    }
  };

  const role = user?.role;
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER' || role === 'ADMIN';
  const isSupervisor = role === 'SUPERVISOR' || isManager;
  const isViewer = role === 'VIEWER';
  const canMarkAttendance = isSupervisor;
  const canManage = isManager;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        refreshUser,
        renewTokenSilently,
        isAuthenticated: !!token && !!user,
        isAdmin,
        isManager,
        isSupervisor,
        isViewer,
        canMarkAttendance,
        canManage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
