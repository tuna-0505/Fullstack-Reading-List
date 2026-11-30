import React from 'react';

const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const FilterBar = ({ filters, authors, onChange }) => {
  const handleField = (key, value) => {
    onChange({ ...filters, [key]: value, page: 1 });
  };

  return (
    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', padding: '12px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
      <input
        type="text"
        placeholder="Search title..."
        value={filters.q}
        onChange={(e) => handleField('q', e.target.value)}
        style={{ padding: '6px 10px', flex: 1, minWidth: '150px' }}
      />

      <select value={filters.author} onChange={(e) => handleField('author', e.target.value)} style={{ padding: '6px' }}>
        <option value="">All Authors</option>
        {authors.map((a) => (
          <option key={a.id} value={a.id}>{a.name}</option>
        ))}
      </select>

      <select value={filters.genre} onChange={(e) => handleField('genre', e.target.value)} style={{ padding: '6px' }}>
        <option value="">All Genres</option>
        {GENRES.map((g) => (
          <option key={g} value={g}>{g}</option>
        ))}
      </select>

      <select value={filters.read} onChange={(e) => handleField('read', e.target.value)} style={{ padding: '6px' }}>
        <option value="">All Status</option>
        <option value="true">Read</option>
        <option value="false">Unread</option>
      </select>

      <input
        type="text"
        placeholder="Filter tag..."
        value={filters.tag}
        onChange={(e) => handleField('tag', e.target.value)}
        style={{ padding: '6px 8px', width: '120px' }}
      />

      <select value={filters.sort} onChange={(e) => handleField('sort', e.target.value)} style={{ padding: '6px' }}>
        <option value="createdAt">Sort: Created</option>
        <option value="title">Sort: Title</option>
        <option value="year">Sort: Year</option>
        <option value="rating">Sort: Rating</option>
      </select>

      <select value={filters.order} onChange={(e) => handleField('order', e.target.value)} style={{ padding: '6px' }}>
        <option value="asc">Asc</option>
        <option value="desc">Desc</option>
      </select>
    </div>
  );
};

export default FilterBar;
