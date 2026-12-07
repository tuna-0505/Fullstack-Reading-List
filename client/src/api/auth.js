import { apiRequest } from './request.js';

export async function registerUser(email, password) {
  const { data } = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  return data;
}

export async function loginUser(email, password) {
  const { data } = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  return data;
}

export async function fetchCurrentUser(signal) {
  const { data } = await apiRequest('/api/me', { method: 'GET', signal });
  return data;
}
