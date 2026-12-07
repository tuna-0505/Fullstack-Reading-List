const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

let currentToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  currentToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const hadToken = Boolean(currentToken);
  if (hadToken) {
    headers['Authorization'] = `Bearer ${currentToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (response.status === 401 && hadToken && typeof unauthorizedHandler === 'function') {
    unauthorizedHandler();
  }

  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data && data.error ? data.error : `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data && Array.isArray(data.details) ? data.details : [];
    throw err;
  }

  return { data, headers: response.headers };
}
