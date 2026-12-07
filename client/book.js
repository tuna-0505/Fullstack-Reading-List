import { apiRequest } from './request.js';

export async function fetchBooks(filters = {}, signal) {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.read !== '' && filters.read !== undefined) params.set('read', filters.read);
  if (filters.author) params.set('author', filters.author);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.order) params.set('order', filters.order);
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  const queryString = params.toString();
  const path = queryString ? `/api/books?${queryString}` : '/api/books';

  const { data, headers } = await apiRequest(path, { method: 'GET', signal });
  const totalCount = Number(headers.get('X-Total-Count') || data.length);

  return { books: data, totalCount };
}

export async function fetchStats(signal) {
  const { data } = await apiRequest('/api/stats', { method: 'GET', signal });
  return data;
}

export async function createBook(bookData) {
  const { data } = await apiRequest('/api/books', {
    method: 'POST',
    body: JSON.stringify(bookData)
  });
  return data;
}

export async function updateBookPut(id, bookData) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: 'PUT',
    body: JSON.stringify(bookData)
  });
  return data;
}

export async function updateBookPatch(id, partialData) {
  const { data } = await apiRequest(`/api/books/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(partialData)
  });
  return data;
}

export async function deleteBook(id) {
  await apiRequest(`/api/books/${id}`, {
    method: 'DELETE'
  });
}
