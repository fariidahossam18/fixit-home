const mongoose = require('mongoose');
const { AREAS } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot be more than 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index -> no two accounts with the same email
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // never returned in queries unless we ask for it with +passwordHash
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      match: [/^\d{10,15}$/, 'Phone must be 10 to 15 digits'],
    },
    role: {
      type: String,
      enum: { values: ['customer', 'technician', 'admin'], message: 'Invalid role' },
      default: 'customer',
    },
    // Embedded document: the address only makes sense inside its user
    address: {
      area: { type: String, enum: { values: AREAS, message: 'Invalid area' } },
      street: { type: String, trim: true, maxlength: [150, 'Street is too long'] },
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Remove the hash and __v whenever a user is sent as JSON
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
