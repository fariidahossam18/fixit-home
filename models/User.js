const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: [2, 'Name must be at least 2 characters'], maxlength: [60, 'Name must be at most 60 characters'] },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email format'] },
    passwordHash: { type: String, required: true, select: false }, // bcrypt hash, hidden from queries
    phone: { type: String, required: [true, 'Phone is required'], match: [/^\d{10,15}$/, 'Phone must be 10 to 15 digits'] },
    role: { type: String, required: true, enum: ['customer', 'technician', 'admin'], default: 'customer' },
    // Embedded object
    address: {
      area: { type: String, trim: true },
      street: { type: String, trim: true, maxlength: [150, 'Street must be at most 150 characters'] },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);