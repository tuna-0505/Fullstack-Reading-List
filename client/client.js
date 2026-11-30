const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data && data.error ? data.error : `Request failed (${response.status})`;
    const err = new Error(message);
    err.details = data && Array.isArray(data.details) ? data.details : [];
    throw err;
  }

  return { data, headers: response.headers };
}
