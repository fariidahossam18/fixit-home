const User = require('../models/User');
const Technician = require('../models/Technician');
const JobRequest = require('../models/JobRequest');
const Quote = require('../models/Quote');
const updateTechnicianRating = require('../utils/updateTechnicianRating');
const { escapeRegex } = require('../utils/helpers');

// GET /api/admin/stats - numbers for the dashboard (aggregation with $group)
const getStats = async (req, res) => {
  const usersByRole = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);
  const jobsByStatus = await JobRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const pendingTechnicians = await Technician.countDocuments({ isVerified: false });
  const totalQuotes = await Quote.countDocuments();

  // [{ _id: 'customer', count: 3 }, ...]  ->  { customer: 3, ... }
  const toObject = (arr) => {
    const obj = {};
    arr.forEach((item) => { obj[item._id] = item.count; });
    return obj;
  };

  res.json({ users: toObject(usersByRole), jobs: toObject(jobsByStatus), pendingTechnicians, totalQuotes });
};

// GET /api/admin/users?role=customer&search=mona
const getUsers = async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    const regex = { $regex: escapeRegex(req.query.search), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json(users);
};

// DELETE /api/admin/users/:id - deletes the user and their related data
const deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user._id.toString() === req.user.userId) return res.status(400).json({ message: 'You cannot delete your own account' });

  if (user.role === 'customer') {
    const jobs = await JobRequest.find({ customer: user._id });
    await Quote.deleteMany({ jobRequest: { $in: jobs.map((j) => j._id) } });
    await JobRequest.deleteMany({ customer: user._id });
    for (const job of jobs) {
      if (job.acceptedTechnician && job.review) await updateTechnicianRating(job.acceptedTechnician);
    }
  }
  if (user.role === 'technician') {
    const technician = await Technician.findOne({ user: user._id });
    if (technician) {
      await Quote.deleteMany({ technician: technician._id, status: { $ne: 'Accepted' } });
      await Technician.findByIdAndDelete(technician._id);
    }
  }

  await User.findByIdAndDelete(user._id);
  res.json({ message: 'User deleted' });
};

// GET /api/admin/technicians?verified=false
const getAllTechnicians = async (req, res) => {
  const filter = {};
  if (req.query.verified === 'true') filter.isVerified = true;
  if (req.query.verified === 'false') filter.isVerified = false;

  const technicians = await Technician.find(filter).sort({ createdAt: -1 }).populate('user', 'email phone');
  res.json(technicians);
};

// PATCH /api/admin/technicians/:id/verify   body: { "isVerified": true }
const setVerified = async (req, res) => {
  if (typeof req.body.isVerified !== 'boolean') return res.status(400).json({ message: 'isVerified must be true or false' });
  const technician = await Technician.findById(req.params.id);
  if (!technician) return res.status(404).json({ message: 'Technician not found' });

  technician.isVerified = req.body.isVerified;
  await technician.save();
  res.json(technician);
};

// PATCH /api/admin/technicians/:id/active   body: { "isActive": false }
const setActive = async (req, res) => {
  if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ message: 'isActive must be true or false' });
  const technician = await Technician.findById(req.params.id);
  if (!technician) return res.status(404).json({ message: 'Technician not found' });

  technician.isActive = req.body.isActive;
  await technician.save();
  res.json(technician);
};

// GET /api/admin/jobs?status=Open&category=Plumbing&area=Maadi
const getAllJobs = async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.category) filter.category = req.query.category;
  if (req.query.area) filter.area = req.query.area;

  const jobs = await JobRequest.find(filter)
    .sort({ createdAt: -1 })
    .populate('customer', 'name email')
    .populate('acceptedTechnician', 'name');
  res.json(jobs);
};

// DELETE /api/admin/jobs/:id/review - remove an inappropriate review
const deleteReview = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (!job.review) return res.status(400).json({ message: 'This job has no review' });

  job.review = undefined;
  await job.save();
  await updateTechnicianRating(job.acceptedTechnician);
  res.json({ message: 'Review removed' });
};

module.exports = { getStats, getUsers, deleteUser, getAllTechnicians, setVerified, setActive, getAllJobs, deleteReview };
