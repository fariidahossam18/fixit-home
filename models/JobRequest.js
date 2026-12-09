const mongoose = require('mongoose');
const { CATEGORIES } = require('./Technician');

// Embedded review (subdocument)
const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, required: [true, 'Rating is required'], min: 1, max: 5 },
    comment: { type: String, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

const jobRequestSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, enum: CATEGORIES },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 1000 },
    area: { type: String, required: true, trim: true },
    address: { type: String, maxlength: 150 },
    preferredDate: {
      type: Date,
      required: true,
      validate: { validator: function (v) { return !this.isNew || v >= startOfToday(); }, message: 'Preferred date cannot be in the past' },
    },
    timeWindow: { type: String, required: true, enum: ['Morning', 'Afternoon', 'Evening'] },
    photos: { type: [String], validate: { validator: (v) => v.length <= 5, message: 'A job can have at most 5 photos' } },
    status: { type: String, required: true, enum: ['Open', 'Quoted', 'Accepted', 'Completed', 'Cancelled'], default: 'Open' },
    acceptedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: 'Technician' },
    review: reviewSchema,
  },
  { timestamps: true }
);

// A review is only allowed when the job is Completed
jobRequestSchema.pre('validate', function () {
  if (this.review && this.status !== 'Completed') {
    this.invalidate('review', 'A review is only allowed when the job is Completed');
  }
});

jobRequestSchema.index({ customer: 1 });
jobRequestSchema.index({ category: 1, area: 1, status: 1 });

module.exports = mongoose.model('JobRequest', jobRequestSchema);