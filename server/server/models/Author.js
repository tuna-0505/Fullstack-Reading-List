import mongoose from 'mongoose';

export function sharedToJsonTransform(doc, ret) {
  ret.id = ret._id.toString();
  delete ret._id;
  delete ret.__v;
  return ret;
}

const currentYear = () => new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Author name is required.'],
      trim: true,
      minlength: [1, 'Author name must be at least 1 character.'],
      maxlength: [100, 'Author name must be at most 100 characters.'],
      unique: true
    },
    born: {
      type: Number,
      validate: [
        {
          validator: (v) => v === undefined || v === null || Number.isInteger(v),
          message: 'Birth year must be an integer.'
        },
        {
          validator: (v) => v === undefined || v === null || v >= 1000,
          message: 'Birth year must be at least 1000.'
        },
        {
          validator: (v) => v === undefined || v === null || v <= currentYear(),
          message: () => `Birth year cannot exceed ${currentYear()}.`
        }
      ]
    }
  },
  {
    timestamps: true,
    strict: true,
    toJSON: { transform: sharedToJsonTransform },
    toObject: { transform: sharedToJsonTransform }
  }
);

export const Author = mongoose.model('Author', authorSchema);
