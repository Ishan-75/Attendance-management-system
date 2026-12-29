import axios from 'axios';
import {
  clearInMemorySession,
  getAccessToken,
  refreshAccessToken,
} from './tokenManager';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

const NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
];

function shouldSkipRefresh(url = '') {
  return NO_REFRESH_PATHS.some((path) => url.includes(path));
}

// Request interceptor attaches the in-memory JWT Bearer token
apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor transparently renews an expired 15-min access token once per request.
// Never logs the user out on network errors, timeouts, or 5xx/cold-start responses.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      shouldSkipRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    const refreshResult = await refreshAccessToken({ force: true });

    if (refreshResult.status === 'ok' && refreshResult.accessToken) {
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${refreshResult.accessToken}`;
      return apiClient(originalRequest);
    }

    if (refreshResult.status === 'unauthorized') {
      clearInMemorySession(true, 'expired');
    }
    // On 'transient_error', preserve the current session and surface the original error.
    return Promise.reject(error);
  }
);

export default apiClient;
