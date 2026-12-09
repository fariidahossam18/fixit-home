const mongoose = require('mongoose');

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

const quoteSchema = new mongoose.Schema(
  {
    jobRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'JobRequest', required: true },
    technician: { type: mongoose.Schema.Types.ObjectId, ref: 'Technician', required: true },
    price: { type: Number, required: true, min: 0 },
    estimatedHours: { type: Number, min: 0.5, max: 72 },
    message: { type: String, maxlength: 500 },
    visitDate: {
      type: Date,
      required: true,
      validate: { validator: function (v) { return !this.isNew || v >= startOfToday(); }, message: 'Visit date cannot be in the past' },
    },
    status: { type: String, required: true, enum: ['Pending', 'Accepted', 'Rejected', 'Withdrawn'], default: 'Pending' },
  },
  { timestamps: true }
);

// Business rules when a new quote is created
quoteSchema.pre('validate', async function () {
  if (!this.isNew) return;
  const tech = await mongoose.model('Technician').findById(this.technician);
  if (!tech || !tech.isVerified || !tech.isActive) {
    this.invalidate('technician', 'Technician must be verified and active to send a quote');
  }
  const job = await mongoose.model('JobRequest').findById(this.jobRequest);
  if (!job || !['Open', 'Quoted'].includes(job.status)) {
    this.invalidate('jobRequest', 'Job must be Open or Quoted to receive quotes');
  }
});

// One quote per technician per job
quoteSchema.index({ jobRequest: 1, technician: 1 }, { unique: true });
quoteSchema.index({ technician: 1 });

module.exports = mongoose.model('Quote', quoteSchema);