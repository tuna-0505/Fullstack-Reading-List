import mongoose from 'mongoose';
import { Author } from './models/Author.js';
import { Book } from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB for seeding...');

    await Book.deleteMany({});
    await Author.deleteMany({});

    await Author.init();
    await Book.init();

    const authors = await Author.insertMany([
      { name: 'Frank Herbert', born: 1920 },
      { name: 'George Orwell', born: 1903 },
      { name: 'Yuval Noah Harari', born: 1976 },
      { name: 'J.R.R. Tolkien', born: 1892 },
      { name: 'Isaac Asimov', born: 1920 }
    ]);

    const [herbert, orwell, harari, tolkien, asimov] = authors;

    await Book.insertMany([
      {
        title: 'Dune',
        author: herbert._id,
        year: 1965,
        genre: 'science',
        read: true,
        rating: 5,
        tags: ['sci-fi', 'classic', 'arrakis']
      },
      {
        title: 'Dune Messiah',
        author: herbert._id,
        year: 1969,
        genre: 'science',
        read: false,
        rating: null,
        tags: ['sequel', 'sci-fi']
      },
      {
        title: '1984',
        author: orwell._id,
        year: 1949,
        genre: 'fiction',
        read: true,
        rating: 5,
        tags: ['dystopia', 'politics']
      },
      {
        title: 'Animal Farm',
        author: orwell._id,
        year: 1945,
        genre: 'fiction',
        read: true,
        rating: 4,
        tags: ['satire']
      },
      {
        title: 'Sapiens',
        author: harari._id,
        year: 2011,
        genre: 'history',
        read: true,
        rating: 4,
        tags: ['anthropology', 'history']
      },
      {
        title: 'The Hobbit',
        author: tolkien._id,
        year: 1937,
        genre: 'fantasy',
        read: false,
        rating: null,
        tags: ['adventure', 'middle-earth']
      },
      {
        title: 'The Fellowship of the Ring',
        author: tolkien._id,
        year: 1954,
        genre: 'fantasy',
        read: true,
        rating: 5,
        tags: ['epic', 'fantasy']
      },
      {
        title: 'Foundation',
        author: asimov._id,
        year: 1951,
        genre: 'science',
        read: false,
        rating: null,
        tags: []
      }
    ]);

    console.log('Seed completed: 5 authors and 8 books inserted.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

seed();
