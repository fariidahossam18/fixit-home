const mongoose = require('mongoose');
const { CATEGORIES, AREAS, TIME_WINDOWS, JOB_STATUSES } = require('../utils/constants');
const { startOfToday } = require('../utils/helpers');

// Embedded sub-document: a review only exists inside its completed job (1 : 1)
const reviewSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    comment: { type: String, trim: true, maxlength: [500, 'Comment cannot be more than 500 characters'] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const jobRequestSchema = new mongoose.Schema(
  {
    // Reference: one customer has many job requests (1 : N)
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot be more than 1000 characters'],
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      enum: { values: AREAS, message: 'Invalid area' },
    },
    address: { type: String, trim: true, maxlength: [150, 'Address is too long'] },
    preferredDate: {
      type: Date,
      required: [true, 'Preferred date is required'],
      validate: {
        // Only check when the job is new or the date was changed
        validator: function (value) {
          if (!this.isNew && !this.isModified('preferredDate')) return true;
          return value >= startOfToday();
        },
        message: 'Preferred date cannot be in the past',
      },
    },
    timeWindow: {
      type: String,
      required: [true, 'Time window is required'],
      enum: { values: TIME_WINDOWS, message: 'Invalid time window' },
    },
    photos: {
      type: [String],
      validate: { validator: (arr) => arr.length <= 5, message: 'You can add up to 5 photos' },
    },
    status: {
      type: String,
      enum: { values: JOB_STATUSES, message: 'Invalid status' },
      default: 'Open',
    },
    // Reference: set when the customer accepts a quote
    acceptedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: 'Technician' },
    review: { type: reviewSchema, default: undefined },
  },
  { timestamps: true }
);

jobRequestSchema.index({ customer: 1 });
jobRequestSchema.index({ category: 1, area: 1, status: 1 });

jobRequestSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('JobRequest', jobRequestSchema);
