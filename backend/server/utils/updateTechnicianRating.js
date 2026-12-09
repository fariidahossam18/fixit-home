const mongoose = require('mongoose');
const JobRequest = require('../models/JobRequest');
const Technician = require('../models/Technician');

// Recalculates a technician's average rating from the reviews of their completed jobs.
// Uses a MongoDB aggregation pipeline: $match (filter) -> $group (calculate)
async function updateTechnicianRating(technicianId) {
  const stats = await JobRequest.aggregate([
    {
      $match: {
        acceptedTechnician: new mongoose.Types.ObjectId(String(technicianId)),
        'review.rating': { $exists: true },
      },
    },
    { $group: { _id: null, avg: { $avg: '$review.rating' }, count: { $sum: 1 } } },
  ]);

  const avg = stats.length > 0 ? Math.round(stats[0].avg * 10) / 10 : 0;
  const count = stats.length > 0 ? stats[0].count : 0;

  await Technician.findByIdAndUpdate(technicianId, { ratingAverage: avg, ratingCount: count });
}

module.exports = updateTechnicianRating;
