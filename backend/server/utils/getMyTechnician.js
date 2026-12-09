const Technician = require('../models/Technician');

// Returns the technician profile of the logged-in technician (or null if not created yet)
function getMyTechnician(req) {
  return Technician.findOne({ user: req.user.userId });
}

module.exports = getMyTechnician;
