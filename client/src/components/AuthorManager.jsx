import React, { useState } from 'react';

const AuthorManager = ({ authors, isAdmin, onAddAuthor, onUpdateAuthor, onDeleteAuthor, busy }) => {
  const [name, setName] = useState('');
  const [born, setBorn] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editBorn, setEditBorn] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { name };
    if (born !== '') payload.born = Number(born);

    const ok = await onAddAuthor(payload);
    if (ok) {
      setName('');
      setBorn('');
    }
  };

  const startEdit = (author) => {
    setEditingId(author.id);
    setEditName(author.name);
    setEditBorn(author.born !== undefined && author.born !== null ? String(author.born) : '');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    const payload = {
      name: editName,
      born: editBorn === '' ? null : Number(editBorn)
    };
    const ok = await onUpdateAuthor(editingId, payload);
    if (ok) {
      setEditingId(null);
    }
  };

  return (
    <div style={{ padding: '14px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '20px' }}>
      <h3 style={{ margin: '0 0 10px 0' }}>Authors</h3>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <input
          type="text"
          placeholder="Author name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ padding: '6px 8px', flex: 1, minWidth: '160px' }}
        />
        <input
          type="number"
          placeholder="Birth year (optional)"
          value={born}
          onChange={(e) => setBorn(e.target.value)}
          style={{ padding: '6px 8px', width: '170px' }}
        />
        <button
          type="submit"
          disabled={busy}
          style={{ padding: '6px 14px', backgroundColor: '#0f766e', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          Add Author
        </button>
      </form>

      {isAdmin && editingId && (
        <form onSubmit={saveEdit} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px', padding: '10px', backgroundColor: '#fef3c7', borderRadius: '6px' }}>
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            required
            style={{ padding: '5px 8px', flex: 1, minWidth: '150px' }}
          />
          <input
            type="number"
            placeholder="Birth year"
            value={editBorn}
            onChange={(e) => setEditBorn(e.target.value)}
            style={{ padding: '5px 8px', width: '140px' }}
          />
          <button type="submit" disabled={busy} style={{ padding: '5px 12px', backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Save
          </button>
          <button type="button" onClick={() => setEditingId(null)} disabled={busy} style={{ padding: '5px 10px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
            Cancel
          </button>
        </form>
      )}

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {authors.map((a) => (
          <span
            key={a.id}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', backgroundColor: '#e2e8f0', borderRadius: '16px', fontSize: '13px' }}
          >
            {a.name}{a.born ? ` (${a.born})` : ''}
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => startEdit(a)}
                  disabled={busy}
                  title="Edit author"
                  style={{ border: 'none', background: 'none', color: '#b45309', fontSize: '12px', cursor: 'pointer', padding: '0 2px' }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteAuthor(a.id)}
                  disabled={busy}
                  title="Delete author"
                  style={{ border: 'none', background: 'none', color: '#dc2626', fontWeight: 'bold', cursor: 'pointer', padding: '0 2px' }}
                >
                  &times;
                </button>
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
};

export default AuthorManager;
