import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { authApi } from '../api/authApi';
import {
  clearInMemorySession,
  getAccessToken,
  getMemoryUser,
  getTokenExpiresAt,
  hasSessionHint,
  isTokenExpiringSoon,
  refreshAccessToken,
  setSessionState,
  subscribeAuthEvents,
  updateMemoryUser,
} from '../api/tokenManager';

const AuthContext = createContext(null);

// Proactively renew ~2 minutes before a 15-minute access token expires
const RENEW_BEFORE_EXPIRY_MS = 2 * 60 * 1000;
const MIN_TIMER_MS = 15 * 1000;
const MAX_TIMER_MS = 5 * 60 * 1000;

const PUBLIC_PATHS = new Set([
  '/',
  '/features',
  '/about',
  '/login',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

function isPublicPath(pathname) {
  return PUBLIC_PATHS.has(pathname);
}

function getNextRefreshDelayMs() {
  const expiresAt = getTokenExpiresAt();
  if (!expiresAt) return 60 * 1000;
  const remainingMs = expiresAt - Date.now() - RENEW_BEFORE_EXPIRY_MS;
  return Math.min(MAX_TIMER_MS, Math.max(MIN_TIMER_MS, remainingMs));
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getMemoryUser());
  const [token, setToken] = useState(() => getAccessToken());
  const [loading, setLoading] = useState(true);
  const [sessionUnavailable, setSessionUnavailable] = useState(false);

  const renewalTimerRef = useRef(null);
  const loggedOutRef = useRef(false);

  const clearRenewalTimer = useCallback(() => {
    if (renewalTimerRef.current) {
      clearTimeout(renewalTimerRef.current);
      renewalTimerRef.current = null;
    }
  }, []);

  const clearLocalSession = useCallback(
    (reason = 'logout') => {
      loggedOutRef.current = true;
      clearRenewalTimer();
      setSessionUnavailable(false);
      clearInMemorySession(true, reason);
      setToken(null);
      setUser(null);
    },
    [clearRenewalTimer]
  );

  const logout = useCallback(async () => {
    loggedOutRef.current = true;
    clearRenewalTimer();
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if server is temporarily unreachable
    } finally {
      clearLocalSession('logout');
    }
  }, [clearRenewalTimer, clearLocalSession]);

  const renewTokenSilently = useCallback(async (opts = {}) => {
    if (loggedOutRef.current) return false;
    const result = await refreshAccessToken(opts);
    if (result.status === 'ok') {
      setSessionUnavailable(false);
      return true;
    }
    if (result.status === 'transient_error') {
      // Keep the existing session alive on network errors or Render cold starts
      return false;
    }
    return false;
  }, []);

  const retrySession = useCallback(async () => {
    loggedOutRef.current = false;
    setLoading(true);
    try {
      const result = await refreshAccessToken({ maxRetries: 1, force: true });
      if (result.status === 'ok') {
        setSessionUnavailable(false);
      } else if (result.status === 'transient_error') {
        setSessionUnavailable(true);
      } else {
        setSessionUnavailable(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Subscribe to cross-tab & interceptor auth state updates
  useEffect(() => {
    const unsubscribe = subscribeAuthEvents((event) => {
      if (event.type === 'session_updated') {
        loggedOutRef.current = false;
        setSessionUnavailable(false);
        setToken(event.accessToken);
        if (event.user !== undefined) {
          setUser(event.user);
        }
      } else if (event.type === 'session_cleared') {
        clearRenewalTimer();
        setSessionUnavailable(false);
        setToken(null);
        setUser(null);
      }
    });
    return unsubscribe;
  }, [clearRenewalTimer]);

  // Restore session on page load via the HttpOnly refresh cookie
  useEffect(() => {
    let cancelled = false;

    const initAuth = async () => {
      const path = typeof window !== 'undefined' ? window.location.pathname : '/';
      const shouldAttemptRestore = hasSessionHint() || !isPublicPath(path);

      if (!shouldAttemptRestore) {
        if (!cancelled) setLoading(false);
        return;
      }

      loggedOutRef.current = false;
      const result = await refreshAccessToken({ maxRetries: 2 });
      if (!cancelled) {
        if (result.status === 'ok') {
          setSessionUnavailable(false);
          setToken(result.accessToken);
          setUser(result.user);
        } else if (result.status === 'transient_error') {
          // Do NOT clear session hint or redirect to /login on network / wake-up failure
          setSessionUnavailable(true);
        } else {
          setSessionUnavailable(false);
          setToken(null);
          setUser(null);
        }
        setLoading(false);
      }
    };

    initAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  // Schedule continuous proactive silent renewal before the 15-min token expires
  useEffect(() => {
    clearRenewalTimer();
    if (!token || loggedOutRef.current) return;

    const scheduleNext = () => {
      clearRenewalTimer();
      const delay = getNextRefreshDelayMs();
      renewalTimerRef.current = setTimeout(async () => {
        if (loggedOutRef.current) return;
        if (isTokenExpiringSoon(RENEW_BEFORE_EXPIRY_MS)) {
          await renewTokenSilently();
        }
        if (!loggedOutRef.current && getAccessToken()) {
          scheduleNext();
        }
      }, delay);
    };

    scheduleNext();

    const handleWake = () => {
      if (document.visibilityState === 'hidden' || loggedOutRef.current) return;
      if (sessionUnavailable) {
        retrySession();
        return;
      }
      if (getAccessToken() && isTokenExpiringSoon(RENEW_BEFORE_EXPIRY_MS)) {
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
  }, [token, sessionUnavailable, clearRenewalTimer, renewTokenSilently, retrySession]);

  const login = async (username_or_email, password) => {
    const res = await authApi.login(username_or_email, password);
    if (res.success && res.data) {
      const { access_token, user: userData, expires_in } = res.data;
      loggedOutRef.current = false;
      setSessionUnavailable(false);
      setSessionState({
        accessToken: access_token,
        user: userData,
        expiresIn: expires_in,
        broadcast: true,
      });
      return userData;
    }
    throw new Error(res.message || 'Login failed');
  };

  const refreshUser = async () => {
    if (getAccessToken()) {
      const res = await authApi.getMe();
      if (res.success && res.data) {
        updateMemoryUser(res.data);
      }
    }
  };

  const role = user?.role;
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER' || role === 'ADMIN';
  const isStrictManager = role === 'MANAGER';
  const isEmployee = role === 'EMPLOYEE';
  const linkedEmployeeId = user?.linked_employee_id ?? null;
  const linkedEmployeeCode = user?.linked_employee_code ?? null;
  const linkedEmployeeName = user?.linked_employee_name ?? null;
  const hasLinkedEmployee = linkedEmployeeId !== null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        sessionUnavailable,
        login,
        logout,
        clearLocalSession,
        retrySession,
        refreshUser,
        renewTokenSilently,
        isAuthenticated: !!token && !!user,
        isAdmin,
        isManager,
        isStrictManager,
        isEmployee,
        linkedEmployeeId,
        linkedEmployeeCode,
        linkedEmployeeName,
        hasLinkedEmployee,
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
