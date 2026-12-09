const mongoose = require('mongoose');
const { CATEGORIES, AREAS } = require('../utils/constants');

const technicianSchema = new mongoose.Schema(
  {
    // Reference: each technician profile belongs to ONE user account (1 : 1)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot be more than 60 characters'],
    },
    category: {
      type: String,
      required: [true, 'Service category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    bio: { type: String, trim: true, maxlength: [500, 'Bio cannot be more than 500 characters'] },
    yearsOfExperience: {
      type: Number,
      min: [0, 'Experience cannot be negative'],
      max: [60, 'Experience cannot be more than 60 years'],
      default: 0,
    },
    photoUrl: {
      type: String,
      trim: true,
      match: [/^$|^https?:\/\/\S+$/, 'Photo must be a valid URL'],
    },
    serviceAreas: {
      type: [{ type: String, enum: { values: AREAS, message: 'Invalid area' } }],
      validate: {
        validator: (areas) => Array.isArray(areas) && areas.length > 0,
        message: 'Choose at least one service area',
      },
    },
    visitFee: {
      type: Number,
      required: [true, 'Visit fee is required'],
      min: [0, 'Visit fee cannot be negative'],
    },
    isVerified: { type: Boolean, default: false }, // set by the admin only
    isActive: { type: Boolean, default: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// Indexes used by the directory search / filter / sort
technicianSchema.index({ category: 1, serviceAreas: 1 });
technicianSchema.index({ ratingAverage: -1 });
technicianSchema.index({ name: 'text', bio: 'text' });

technicianSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Technician', technicianSchema);
