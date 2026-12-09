const mongoose = require('mongoose');
const { QUOTE_STATUSES } = require('../utils/constants');
const { startOfToday } = require('../utils/helpers');

const quoteSchema = new mongoose.Schema(
  {
    // References: one job has many quotes, one technician sends many quotes
    jobRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'JobRequest', required: true },
    technician: { type: mongoose.Schema.Types.ObjectId, ref: 'Technician', required: true },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    estimatedHours: {
      type: Number,
      min: [0.5, 'Estimated time must be at least 0.5 hours'],
      max: [72, 'Estimated time cannot be more than 72 hours'],
    },
    message: { type: String, trim: true, maxlength: [500, 'Message cannot be more than 500 characters'] },
    visitDate: {
      type: Date,
      required: [true, 'Visit date is required'],
      validate: {
        validator: function (value) {
          if (!this.isNew && !this.isModified('visitDate')) return true;
          return value >= startOfToday();
        },
        message: 'Visit date cannot be in the past',
      },
    },
    status: {
      type: String,
      enum: { values: QUOTE_STATUSES, message: 'Invalid status' },
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// One quote per technician per job
quoteSchema.index({ jobRequest: 1, technician: 1 }, { unique: true });
quoteSchema.index({ technician: 1 });

quoteSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Quote', quoteSchema);
