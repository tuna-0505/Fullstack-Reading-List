import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { Author } from './models/Author.js';
import { Book, VALID_GENRES } from './models/Book.js';

const app = express();
const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const VALID_SORT_FIELDS = ['title', 'year', 'rating', 'createdAt'];
const VALID_ORDERS = ['asc', 'desc'];

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    exposedHeaders: ['Location', 'X-Total-Count']
  })
);

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

app.use(express.json());

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  }
  return next(err);
});

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function handleDbError(err, res, next) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: 'Validation failed.', details });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid identifier format for '${err.path}'.` });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate resource violates unique constraint.' });
  }
  return next(err);
}

// ================= AUTHORS ROUTES =================

app.get('/api/authors', async (req, res, next) => {
  try {
    const authors = await Author.find().sort({ name: 1 });
    return res.status(200).json(authors);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get('/api/authors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format.' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found.' });
    }
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post('/api/authors', async (req, res, next) => {
  try {
    const body = { ...(req.body || {}) };
    delete body.id;
    delete body._id;

    const created = await Author.create(body);
    return res
      .status(201)
      .location(`/api/authors/${created.id}`)
      .json(created);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch('/api/authors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format.' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found.' });
    }

    const updates = { ...(req.body || {}) };
    delete updates.id;
    delete updates._id;

    Object.assign(author, updates);
    await author.save();
    return res.status(200).json(author);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete('/api/authors/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid author ID format.' });
    }
    const author = await Author.findById(req.params.id);
    if (!author) {
      return res.status(404).json({ error: 'Author not found.' });
    }

    const bookCount = await Book.countDocuments({ author: author._id });
    if (bookCount > 0) {
      return res.status(409).json({
        error: `Cannot delete author '${author.name}' because ${bookCount} book(s) still reference them.`
      });
    }

    await author.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// ================= BOOKS ROUTES =================

app.get('/api/books', async (req, res, next) => {
  try {
    const queryKeys = ['genre', 'read', 'author', 'tag', 'q', 'sort', 'order', 'limit', 'page'];
    for (const key of queryKeys) {
      if (Array.isArray(req.query[key])) {
        return res.status(400).json({ error: `Repeated query parameter '${key}' is not allowed.` });
      }
    }

    const filter = {};

    if (req.query.genre !== undefined && req.query.genre !== '') {
      if (!VALID_GENRES.includes(req.query.genre)) {
        return res.status(400).json({ error: `Invalid genre. Allowed: ${VALID_GENRES.join(', ')}.` });
      }
      filter.genre = req.query.genre;
    }

    if (req.query.read !== undefined && req.query.read !== '') {
      if (req.query.read !== 'true' && req.query.read !== 'false') {
        return res.status(400).json({ error: "Query parameter 'read' must be 'true' or 'false'." });
      }
      filter.read = req.query.read === 'true';
    }

    if (req.query.author !== undefined && req.query.author !== '') {
      if (!mongoose.isValidObjectId(req.query.author)) {
        return res.status(400).json({ error: 'Invalid author ID in filter.' });
      }
      filter.author = req.query.author;
    }

    if (req.query.tag !== undefined && req.query.tag !== '') {
      filter.tags = String(req.query.tag).trim().toLowerCase();
    }

    if (req.query.q !== undefined && req.query.q !== '') {
      const safePattern = escapeRegex(String(req.query.q).trim());
      filter.title = { $regex: safePattern, $options: 'i' };
    }

    const sortField = req.query.sort !== undefined && req.query.sort !== '' ? req.query.sort : 'createdAt';
    if (!VALID_SORT_FIELDS.includes(sortField)) {
      return res.status(400).json({ error: `Invalid sort field. Allowed: ${VALID_SORT_FIELDS.join(', ')}.` });
    }

    const order = req.query.order !== undefined && req.query.order !== '' ? req.query.order : 'asc';
    if (!VALID_ORDERS.includes(order)) {
      return res.status(400).json({ error: "Invalid order. Allowed: 'asc' or 'desc'." });
    }

    let limit = 10;
    if (req.query.limit !== undefined && req.query.limit !== '') {
      if (!/^[1-9]\d*$/.test(String(req.query.limit))) {
        return res.status(400).json({ error: 'Limit must be an integer between 1 and 50.' });
      }
      limit = Number(req.query.limit);
      if (limit < 1 || limit > 50) {
        return res.status(400).json({ error: 'Limit must be between 1 and 50.' });
      }
    }

    let page = 1;
    if (req.query.page !== undefined && req.query.page !== '') {
      if (!/^[1-9]\d*$/.test(String(req.query.page))) {
        return res.status(400).json({ error: 'Page must be a positive integer.' });
      }
      page = Number(req.query.page);
    }

    const sortDir = order === 'asc' ? 1 : -1;
    const skip = (page - 1) * limit;

    const [books, totalCount] = await Promise.all([
      Book.find(filter)
        .sort({ [sortField]: sortDir, _id: 1 })
        .skip(skip)
        .limit(limit)
        .populate('author', 'name'),
      Book.countDocuments(filter)
    ]);

    res.set('X-Total-Count', String(totalCount));
    return res.status(200).json(books);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.get('/api/books/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format.' });
    }
    const book = await Book.findById(req.params.id).populate('author', 'name');
    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.post('/api/books', async (req, res, next) => {
  try {
    const body = { ...(req.body || {}) };
    delete body.id;
    delete body._id;

    if (!body.author || !mongoose.isValidObjectId(body.author)) {
      return res.status(400).json({
        error: 'Validation failed.',
        details: ['A valid existing author ID is required.']
      });
    }

    const authorExists = await Author.exists({ _id: body.author });
    if (!authorExists) {
      return res.status(400).json({
        error: 'Referenced author does not exist.',
        details: ['Referenced author does not exist.']
      });
    }

    const created = await Book.create(body);
    await created.populate('author', 'name');

    return res
      .status(201)
      .location(`/api/books/${created.id}`)
      .json(created);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.put('/api/books/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format.' });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const body = { ...(req.body || {}) };
    delete body.id;
    delete body._id;

    if (!body.author || !mongoose.isValidObjectId(body.author)) {
      return res.status(400).json({
        error: 'Validation failed.',
        details: ['A valid existing author ID is required.']
      });
    }

    const authorExists = await Author.exists({ _id: body.author });
    if (!authorExists) {
      return res.status(400).json({
        error: 'Referenced author does not exist.',
        details: ['Referenced author does not exist.']
      });
    }

    // Complete replacement: omitted optional fields return to schema defaults
    book.title = body.title;
    book.author = body.author;
    book.year = body.year;
    book.genre = body.genre !== undefined ? body.genre : 'other';
    book.read = body.read !== undefined ? body.read : false;
    book.rating = body.rating !== undefined ? body.rating : null;
    book.tags = body.tags !== undefined ? body.tags : [];

    await book.save();
    await book.populate('author', 'name');
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.patch('/api/books/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format.' });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const updates = { ...(req.body || {}) };
    delete updates.id;
    delete updates._id;

    if (updates.author !== undefined) {
      if (!mongoose.isValidObjectId(updates.author)) {
        return res.status(400).json({
          error: 'Validation failed.',
          details: ['A valid existing author ID is required.']
        });
      }
      const authorExists = await Author.exists({ _id: updates.author });
      if (!authorExists) {
        return res.status(400).json({
          error: 'Referenced author does not exist.',
          details: ['Referenced author does not exist.']
        });
      }
    }

    if (updates.read === false && updates.rating === undefined) {
      updates.rating = null;
    }

    Object.assign(book, updates);
    await book.save();
    await book.populate('author', 'name');
    return res.status(200).json(book);
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

app.delete('/api/books/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid book ID format.' });
    }
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    await book.deleteOne();
    return res.status(204).send();
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// ================= STATS ROUTE =================

app.get('/api/stats', async (req, res, next) => {
  try {
    const allBooks = await Book.find({}, 'genre read rating');
    const total = allBooks.length;
    const readCount = allBooks.filter((b) => b.read).length;
    const unreadCount = total - readCount;

    const ratedBooks = allBooks.filter((b) => b.rating !== null);
    const averageRating =
      ratedBooks.length > 0
        ? Number((ratedBooks.reduce((sum, b) => sum + b.rating, 0) / ratedBooks.length).toFixed(2))
        : null;

    const byGenre = allBooks.reduce((acc, b) => {
      acc[b.genre] = (acc[b.genre] || 0) + 1;
      return acc;
    }, {});

    return res.status(200).json({
      total,
      read: readCount,
      unread: unreadCount,
      averageRating,
      byGenre
    });
  } catch (err) {
    return handleDbError(err, res, next);
  }
});

// 404 fallback for unmatched /api paths
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'Not found' });
});

// Global 4-parameter error handler
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  return res.status(500).json({ error: 'Something went wrong' });
});

// Connect to MongoDB and initialize indexes before listening
async function startServer() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');

    await Promise.all([Author.init(), Book.init()]);
    console.log('Database indexes initialized.');

    app.listen(PORT, () => {
      console.log(`Reading List API server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

startServer();
