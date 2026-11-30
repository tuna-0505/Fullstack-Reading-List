import mongoose from 'mongoose';
import { sharedToJsonTransform } from './Author.js';

export const VALID_GENRES = [
  'fiction',
  'non-fiction',
  'science',
  'history',
  'fantasy',
  'other'
];

const currentYear = () => new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required.'],
      trim: true,
      minlength: [1, 'Title must be at least 1 character.'],
      maxlength: [100, 'Title must be at most 100 characters.']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, 'Author reference is required.']
    },
    year: {
      type: Number,
      required: [true, 'Publication year is required.'],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Year must be an integer.'
        },
        {
          validator: (v) => v >= 1000,
          message: 'Year must be at least 1000.'
        },
        {
          validator: (v) => v <= currentYear(),
          message: () => `Year cannot exceed ${currentYear()}.`
        }
      ]
    },
    genre: {
      type: String,
      enum: {
        values: VALID_GENRES,
        message: `Genre must be one of: ${VALID_GENRES.join(', ')}.`
      },
      default: 'other'
    },
    read: {
      type: Boolean,
      default: false
    },
    rating: {
      type: Number,
      default: null,
      validate: [
        {
          validator: (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 5),
          message: 'Rating must be an integer between 1 and 5, or null.'
        },
        {
          validator: function (v) {
            if (v !== null && !this.read) {
              return false;
            }
            return true;
          },
          message: 'A rating is allowed only when read is true.'
        }
      ]
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minlength: [1, 'Each tag must be at least 1 character.'],
          maxlength: [20, 'Each tag must be at most 20 characters.']
        }
      ],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 5,
        message: 'A book can have at most 5 tags.'
      }
    }
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: sharedToJsonTransform },
    toObject: { transform: sharedToJsonTransform }
  }
);

// Case-insensitive compound unique index on title + author
bookSchema.index(
  { title: 1, author: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export const Book = mongoose.model('Book', bookSchema);
