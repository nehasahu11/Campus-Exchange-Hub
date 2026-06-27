/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Central API Helper
   Wraps fetch with JWT auth, error handling, 401 redirect
═══════════════════════════════════════════════════════════ */

const API_BASE  = '/api';
const TOKEN_KEY = 'ceh_token';
const USER_KEY  = 'ceh_user';

/**
 * Core fetch wrapper.
 * Attaches JWT header automatically.
 * Redirects to login on 401.
 * Throws on any non-2xx response.
 */
const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem(TOKEN_KEY);

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  // When sending FormData, let the browser set Content-Type with boundary
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error('Network error. Please check your internet connection.');
  }

  if (response.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/pages/login.html?redirect=${currentPath}`;
    return;
  }

  const data = await response.json().catch(() => ({
    success: false,
    message: 'Invalid server response.',
  }));

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong.');
    error.status = response.status;
    error.data   = data;
    throw error;
  }

  return data;
};

/* ─── HTTP Method Shortcuts ──────────────────────────────── */
const get = (endpoint) =>
  request(endpoint, { method: 'GET' });

const post = (endpoint, body) =>
  request(endpoint, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body),
  });

const put = (endpoint, body) =>
  request(endpoint, {
    method: 'PUT',
    body: body instanceof FormData ? body : JSON.stringify(body),
  });

const patch = (endpoint, body) =>
  request(endpoint, {
    method: 'PATCH',
    body: body instanceof FormData ? body : JSON.stringify(body),
  });

const del = (endpoint) =>
  request(endpoint, { method: 'DELETE' });

/* ─── Auth Helpers ───────────────────────────────────────── */
const getToken      = () => localStorage.getItem(TOKEN_KEY);
const setAuth       = (token, user) => { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); };
const clearAuth     = () => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); };
const getCurrentUser = () => { try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; } };
const isLoggedIn    = () => !!getToken();

/* ─── Navigation Guards ──────────────────────────────────── */
const requireAuth = () => {
  if (!isLoggedIn()) {
    const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/pages/login.html?redirect=${currentPath}`;
  }
};

const requireGuest = () => {
  if (isLoggedIn()) window.location.href = '/pages/dashboard.html';
};

/* ─── Export ─────────────────────────────────────────────── */
window.API = {
  get, post, put, patch, del,
  getToken, setAuth, clearAuth,
  getCurrentUser, isLoggedIn,
  requireAuth, requireGuest,
};