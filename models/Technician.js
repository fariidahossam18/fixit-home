const mongoose = require('mongoose');

const CATEGORIES = ['Plumbing', 'Electrical', 'AC Repair', 'Carpentry', 'Painting', 'Appliance Repair'];

const technicianSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // reference
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    category: { type: String, required: true, enum: CATEGORIES, index: true },
    bio: { type: String, maxlength: 500 },
    yearsOfExperience: { type: Number, min: 0, max: 60 },
    photoUrl: { type: String },
    serviceAreas: {
      type: [String],
      required: true,
      validate: { validator: (v) => Array.isArray(v) && v.length >= 1, message: 'At least one service area is required' },
    },
    visitFee: { type: Number, required: true, min: 0 },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

technicianSchema.index({ category: 1, serviceAreas: 1 });
technicianSchema.index({ ratingAverage: -1 });
technicianSchema.index({ name: 'text', bio: 'text' });

module.exports = mongoose.model('Technician', technicianSchema);
module.exports.CATEGORIES = CATEGORIES;