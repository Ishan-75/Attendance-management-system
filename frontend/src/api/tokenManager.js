import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const SESSION_HINT_KEY = 'sh_has_session';
const CHANNEL_NAME = 'shifthorizon_auth';
const LOCK_NAME = 'shifthorizon_auth_refresh';

// Dedicated client without interceptors so refresh calls never recurse.
// Longer timeout accommodates Render cold starts without falsely logging out.
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Purely in-memory session state (never persist tokens in localStorage/sessionStorage)
let memoryAccessToken = null;
let memoryUser = null;
let memoryExpiresAt = 0; // unix ms
let lastRefreshedAt = 0;
let inFlightRefresh = null;

// Clean up any legacy tokens saved before Phase 3
try {
  localStorage.removeItem('access_token');
  localStorage.removeItem('user_info');
} catch {
  // ignore storage access errors
}

const listeners = new Set();
let authChannel = null;

function ensureChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!authChannel) {
    authChannel = new BroadcastChannel(CHANNEL_NAME);
    authChannel.onmessage = (event) => {
      const msg = event?.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'TOKEN_REFRESHED' || msg.type === 'LOGIN') {
        memoryAccessToken = msg.accessToken || null;
        memoryUser = msg.user || null;
        memoryExpiresAt = msg.expiresAt || 0;
        lastRefreshedAt = msg.refreshedAt || Date.now();
        setSessionHint(true);
        emit({ type: 'session_updated', accessToken: memoryAccessToken, user: memoryUser });
      } else if (msg.type === 'LOGOUT') {
        clearInMemorySession(false);
        setSessionHint(false);
        emit({ type: 'session_cleared', reason: msg.reason || 'logout' });
      }
    };
  }
  return authChannel;
}

ensureChannel();

function emit(event) {
  listeners.forEach((cb) => {
    try {
      cb(event);
    } catch {
      // ignore listener errors
    }
  });
}

export function subscribeAuthEvents(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function setSessionHint(active) {
  try {
    if (active) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function hasSessionHint() {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function getAccessToken() {
  return memoryAccessToken;
}

export function getMemoryUser() {
  return memoryUser;
}

export function getTokenExpiresAt() {
  return memoryExpiresAt;
}

export function setSessionState({ accessToken, user, expiresIn, broadcast = true }) {
  const now = Date.now();
  memoryAccessToken = accessToken || null;
  if (user !== undefined) {
    memoryUser = user;
  }
  if (typeof expiresIn === 'number' && expiresIn > 0) {
    memoryExpiresAt = now + expiresIn * 1000;
  } else if (accessToken) {
    memoryExpiresAt = parseJwtExpMs(accessToken);
  } else {
    memoryExpiresAt = 0;
  }
  lastRefreshedAt = now;
  setSessionHint(Boolean(accessToken));

  if (broadcast) {
    ensureChannel()?.postMessage({
      type: 'TOKEN_REFRESHED',
      accessToken: memoryAccessToken,
      user: memoryUser,
      expiresAt: memoryExpiresAt,
      refreshedAt: lastRefreshedAt,
    });
  }
  emit({ type: 'session_updated', accessToken: memoryAccessToken, user: memoryUser });
}

export function updateMemoryUser(user) {
  memoryUser = user;
  emit({ type: 'session_updated', accessToken: memoryAccessToken, user: memoryUser });
}

export function clearInMemorySession(broadcast = true, reason = 'logout') {
  memoryAccessToken = null;
  memoryUser = null;
  memoryExpiresAt = 0;
  setSessionHint(false);
  if (broadcast) {
    ensureChannel()?.postMessage({ type: 'LOGOUT', reason });
  }
  emit({ type: 'session_cleared', reason });
}

export function parseJwtExpMs(jwt) {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return 0;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function isTokenExpiringSoon(bufferMs = 120 * 1000) {
  if (!memoryAccessToken) return true;
  if (!memoryExpiresAt) return true;
  return memoryExpiresAt - Date.now() <= bufferMs;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function performHttpRefresh({ maxRetries = 0 } = {}) {
  let attempt = 0;
  while (true) {
    try {
      const res = await refreshClient.post('/auth/refresh');
      const payload = res.data;
      if (payload?.success && payload?.data?.access_token) {
        const { access_token, user, expires_in } = payload.data;
        setSessionState({
          accessToken: access_token,
          user,
          expiresIn: expires_in,
          broadcast: true,
        });
        return { status: 'ok', accessToken: access_token, user, expiresIn: expires_in };
      }
      // Unexpected 200 payload — treat as transient rather than logging out
      return { status: 'transient_error', error: new Error('Unexpected refresh response') };
    } catch (err) {
      const httpStatus = err?.response?.status;
      // Only confirmed 401/403 from /auth/refresh revokes the session
      if (httpStatus === 401 || httpStatus === 403) {
        clearInMemorySession(true, 'expired');
        return { status: 'unauthorized', error: err };
      }
      // Network error, timeout, Render cold start (502/503/504), or 429/500 — NEVER log out
      if (attempt < maxRetries) {
        attempt += 1;
        await sleep(1500 * attempt);
        continue;
      }
      return { status: 'transient_error', error: err };
    }
  }
}

/**
 * Single-flight, cross-tab safe token refresh using Web Locks + BroadcastChannel.
 * Guarantees at most one refresh call executes at a time so rotating refresh cookies never race.
 */
export async function refreshAccessToken({ maxRetries = 0, force = false } = {}) {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  const requestedAt = Date.now();
  const run = async () => {
    // Another tab may have already rotated while we waited for the Web Lock
    if (!force && lastRefreshedAt > requestedAt && memoryAccessToken && !isTokenExpiringSoon(60 * 1000)) {
      return { status: 'ok', accessToken: memoryAccessToken, user: memoryUser };
    }
    return performHttpRefresh({ maxRetries });
  };

  inFlightRefresh = (async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
        return await navigator.locks.request(LOCK_NAME, { mode: 'exclusive' }, async () => run());
      }
      return await run();
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}
