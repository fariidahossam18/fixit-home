const Technician = require('../models/Technician');
const JobRequest = require('../models/JobRequest');
const getMyTechnician = require('../utils/getMyTechnician');
const { pick, getPagination } = require('../utils/helpers');

const PROFILE_FIELDS = ['name', 'category', 'bio', 'yearsOfExperience', 'photoUrl', 'serviceAreas', 'visitFee'];

const SORT_OPTIONS = {
  rating: { ratingAverage: -1, ratingCount: -1 },
  feeAsc: { visitFee: 1 },
  feeDesc: { visitFee: -1 },
  experience: { yearsOfExperience: -1 },
  newest: { createdAt: -1 },
};

// GET /api/technicians  (public)
// SEARCH + FILTER + SORT + pages, all from the query string, e.g.
// /api/technicians?category=Plumbing&area=Maadi&minRating=4&maxFee=300&search=heater&sort=feeAsc&page=1
const getTechnicians = async (req, res) => {
  const { category, area, minRating, maxFee, search, sort } = req.query;

  if ((minRating && isNaN(minRating)) || (maxFee && isNaN(maxFee))) {
    return res.status(400).json({ message: 'minRating and maxFee must be numbers' });
  }

  const filter = { isVerified: true, isActive: true }; // customers only see approved technicians
  if (category) filter.category = category;
  if (area) filter.serviceAreas = area; // matches when the array contains this area
  if (minRating) filter.ratingAverage = { $gte: Number(minRating) };
  if (maxFee) filter.visitFee = { $lte: Number(maxFee) };
  if (search) filter.$text = { $search: search }; // uses the text index on name + bio

  const sortBy = SORT_OPTIONS[sort] || SORT_OPTIONS.rating;
  const { page, limit, skip } = getPagination(req.query, 9);

  const technicians = await Technician.find(filter).sort(sortBy).skip(skip).limit(limit);
  const total = await Technician.countDocuments(filter);

  res.json({ technicians, total, page, pages: Math.ceil(total / limit) });
};

// GET /api/technicians/:id  (public) - profile + reviews
const getTechnicianById = async (req, res) => {
  const technician = await Technician.findById(req.params.id);
  if (!technician || !technician.isVerified || !technician.isActive) {
    return res.status(404).json({ message: 'Technician not found' });
  }

  const reviews = await JobRequest.find({ acceptedTechnician: technician._id, 'review.rating': { $exists: true } })
    .select('title category review customer')
    .populate('customer', 'name')
    .sort({ 'review.createdAt': -1 })
    .limit(20);
  const completedJobs = await JobRequest.countDocuments({ acceptedTechnician: technician._id, status: 'Completed' });

  res.json({ technician, reviews, completedJobs });
};

// GET /api/technicians/me  (technician)
const getMyProfile = async (req, res) => {
  const technician = await getMyTechnician(req);
  if (!technician) return res.status(404).json({ message: 'You have not created your technician profile yet' });
  res.json(technician);
};

// POST /api/technicians  (technician) - CREATE own profile
const createProfile = async (req, res) => {
  const existing = await getMyTechnician(req);
  if (existing) return res.status(409).json({ message: 'You already have a technician profile' });

  const technician = new Technician({ ...pick(req.body, PROFILE_FIELDS), user: req.user.userId });
  await technician.save();
  res.status(201).json(technician);
};

// PUT /api/technicians/me  (technician) - UPDATE own profile
const updateMyProfile = async (req, res) => {
  const technician = await getMyTechnician(req);
  if (!technician) return res.status(404).json({ message: 'You have not created your technician profile yet' });

  Object.assign(technician, pick(req.body, PROFILE_FIELDS));
  await technician.save();
  res.json(technician);
};

module.exports = { getTechnicians, getTechnicianById, getMyProfile, createProfile, updateMyProfile };
