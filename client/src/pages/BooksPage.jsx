import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../AuthContext.jsx';
import {
  fetchBooks,
  fetchStats,
  createBook,
  updateBookPut,
  updateBookPatch,
  deleteBook
} from '../api/books.js';
import {
  fetchAuthors,
  createAuthor,
  updateAuthor,
  deleteAuthor
} from '../api/authors.js';
import StatsPanel from '../components/StatsPanel.jsx';
import AuthorManager from '../components/AuthorManager.jsx';
import FilterBar from '../components/FilterBar.jsx';
import BookForm from '../components/BookForm.jsx';
import BookItem from '../components/BookItem.jsx';

export default function BooksPage() {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);

  const [filters, setFilters] = useState({
    q: '',
    genre: '',
    read: '',
    author: '',
    tag: '',
    sort: 'createdAt',
    order: 'asc',
    page: 1,
    limit: 5
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingBook, setEditingBook] = useState(null);

  const loadAuthorsAndStats = useCallback(async (signal) => {
    try {
      const [authorList, statsData] = await Promise.all([
        fetchAuthors(signal),
        fetchStats(signal)
      ]);
      setAuthors(authorList);
      setStats(statsData);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Failed to load metadata:', err);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchBooks(filters, controller.signal)
      .then(({ books: fetchedBooks, totalCount: total }) => {
        setBooks(fetchedBooks);
        setTotalCount(total);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setLoading(false);
        }
      });

    loadAuthorsAndStats(controller.signal);

    return () => controller.abort();
  }, [filters, loadAuthorsAndStats]);

  const refreshAll = async (overridePage = filters.page) => {
    const activeFilters = { ...filters, page: overridePage };
    const [{ books: latestBooks, totalCount: total }, latestAuthors, latestStats] =
      await Promise.all([
        fetchBooks(activeFilters),
        fetchAuthors(),
        fetchStats()
      ]);
    setBooks(latestBooks);
    setTotalCount(total);
    setAuthors(latestAuthors);
    setStats(latestStats);
  };

  const handleServerError = (err) => {
    setActionError({
      message: err.message,
      details: err.details || []
    });
  };

  const handleAddAuthor = async (authorPayload) => {
    setSubmitting(true);
    setActionError(null);
    try {
      await createAuthor(authorPayload);
      await refreshAll();
      return true;
    } catch (err) {
      handleServerError(err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateAuthor = async (authorId, authorPayload) => {
    setSubmitting(true);
    setActionError(null);
    try {
      await updateAuthor(authorId, authorPayload);
      await refreshAll();
      return true;
    } catch (err) {
      handleServerError(err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAuthor = async (authorId) => {
    setSubmitting(true);
    setActionError(null);
    try {
      await deleteAuthor(authorId);
      if (filters.author === authorId) {
        setFilters((prev) => ({ ...prev, author: '', page: 1 }));
      } else {
        await refreshAll();
      }
    } catch (err) {
      handleServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormSubmit = async (payload, editId) => {
    setSubmitting(true);
    setActionError(null);
    try {
      if (editId) {
        await updateBookPut(editId, payload);
        setEditingBook(null);
      } else {
        await createBook(payload);
      }
      await refreshAll();
      return true;
    } catch (err) {
      handleServerError(err);
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleRead = async (book) => {
    setSubmitting(true);
    setActionError(null);
    try {
      const nextRead = !book.read;
      await updateBookPatch(book.id, {
        read: nextRead,
        rating: nextRead ? book.rating : null
      });
      await refreshAll();
    } catch (err) {
      handleServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRate = async (id, rating) => {
    setSubmitting(true);
    setActionError(null);
    try {
      await updateBookPatch(id, { rating });
      await refreshAll();
    } catch (err) {
      handleServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setSubmitting(true);
    setActionError(null);
    try {
      await deleteBook(id);
      if (editingBook && editingBook.id === id) {
        setEditingBook(null);
      }

      if (books.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await refreshAll();
      }
    } catch (err) {
      handleServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / filters.limit));

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '24px', fontFamily: 'Segoe UI, sans-serif', color: '#1e293b' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid #cbd5e1' }}>
        <h1 style={{ margin: 0, fontSize: '24px' }}>Reading List Manager</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px' }}>
          <span>
            Signed in as <strong>{user?.email}</strong>{' '}
            <span style={{ padding: '2px 8px', borderRadius: '12px', backgroundColor: isAdmin ? '#fef3c7' : '#e0f2fe', color: isAdmin ? '#92400e' : '#075985', fontWeight: 'bold', fontSize: '12px' }}>
              {user?.role}
            </span>
          </span>
          <button
            type="button"
            onClick={() => logout()}
            style={{ padding: '6px 12px', backgroundColor: '#475569', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            Log out
          </button>
        </div>
      </header>

      <StatsPanel stats={stats} />

      {actionError && (
        <div style={{ padding: '12px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '6px', marginBottom: '16px', border: '1px solid #f87171' }}>
          <strong>Server Error:</strong> {actionError.message}
          {actionError.details.length > 0 && (
            <ul style={{ margin: '6px 0 0 20px', padding: 0 }}>
              {actionError.details.map((d, idx) => (
                <li key={idx}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AuthorManager
        authors={authors}
        isAdmin={isAdmin}
        onAddAuthor={handleAddAuthor}
        onUpdateAuthor={handleUpdateAuthor}
        onDeleteAuthor={handleDeleteAuthor}
        busy={submitting}
      />

      <BookForm
        authors={authors}
        editingBook={editingBook}
        onSubmit={handleFormSubmit}
        onCancelEdit={() => setEditingBook(null)}
        submitting={submitting}
      />

      <FilterBar filters={filters} authors={authors} onChange={setFilters} />

      {loading && <p>Loading your books...</p>}
      {error && <p style={{ color: '#dc2626' }}>Error loading list: {error}</p>}

      {!loading && !error && books.length === 0 && (
        <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
          No books match the current filters.
        </p>
      )}

      {!loading && !error && books.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {books.map((book) => (
            <BookItem
              key={book.id}
              book={book}
              onToggleRead={handleToggleRead}
              onRate={handleRate}
              onEdit={setEditingBook}
              onDelete={handleDelete}
              busy={submitting}
            />
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
        <button
          disabled={loading || filters.page <= 1}
          onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
          style={{ padding: '6px 14px', cursor: filters.page <= 1 ? 'not-allowed' : 'pointer' }}
        >
          &larr; Previous
        </button>

        <span style={{ fontSize: '14px', color: '#475569' }}>
          Page <strong>{filters.page}</strong> of <strong>{totalPages}</strong> (Total: {totalCount})
        </span>

        <button
          disabled={loading || filters.page >= totalPages}
          onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
          style={{ padding: '6px 14px', cursor: filters.page >= totalPages ? 'not-allowed' : 'pointer' }}
        >
          Next &rarr;
        </button>
      </div>
    </div>
  );
}
