const JobRequest = require('../models/JobRequest');
const Quote = require('../models/Quote');
const getMyTechnician = require('../utils/getMyTechnician');
const updateTechnicianRating = require('../utils/updateTechnicianRating');
const { pick, getPagination, escapeRegex, startOfToday } = require('../utils/helpers');

const JOB_FIELDS = ['category', 'title', 'description', 'area', 'address', 'preferredDate', 'timeWindow', 'photos'];

// true if the logged-in user is the customer who posted this job
const isOwner = (job, req) => job.customer.toString() === req.user.userId;

// POST /api/jobs  (customer) - CREATE
const createJob = async (req, res) => {
  const job = new JobRequest({ ...pick(req.body, JOB_FIELDS), customer: req.user.userId });
  await job.save();
  res.status(201).json(job);
};

// GET /api/jobs/mine?status=Open&sort=date  (customer) - READ own jobs
const getMyJobs = async (req, res) => {
  const filter = { customer: req.user.userId };
  if (req.query.status) filter.status = req.query.status;
  const sortBy = req.query.sort === 'date' ? { preferredDate: 1 } : { createdAt: -1 };

  const jobs = await JobRequest.find(filter)
    .sort(sortBy)
    .populate('acceptedTechnician', 'name category ratingAverage');

  // Count the quotes of every job in ONE aggregation query
  const counts = await Quote.aggregate([
    { $match: { jobRequest: { $in: jobs.map((j) => j._id) }, status: { $ne: 'Withdrawn' } } },
    { $group: { _id: '$jobRequest', count: { $sum: 1 } } },
  ]);
  const countMap = {};
  counts.forEach((c) => { countMap[c._id.toString()] = c.count; });

  res.json(jobs.map((job) => ({ ...job.toJSON(), quoteCount: countMap[job._id.toString()] || 0 })));
};

// GET /api/jobs/open?area=Maadi&search=leak&sort=date&page=1  (technician)
// Open jobs that match the technician's category and service areas
const getOpenJobs = async (req, res) => {
  const technician = await getMyTechnician(req);
  if (!technician) return res.status(403).json({ message: 'Please create your technician profile first' });

  const filter = {
    status: { $in: ['Open', 'Quoted'] },
    category: technician.category,
    area: { $in: technician.serviceAreas },
    preferredDate: { $gte: startOfToday() },
  };
  if (req.query.area) {
    if (!technician.serviceAreas.includes(req.query.area)) {
      return res.status(400).json({ message: 'This area is not one of your service areas' });
    }
    filter.area = req.query.area;
  }
  if (req.query.search) filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' };

  const sortBy = req.query.sort === 'date' ? { preferredDate: 1 } : { createdAt: -1 };
  const { page, limit, skip } = getPagination(req.query, 10);

  const jobs = await JobRequest.find(filter).sort(sortBy).skip(skip).limit(limit).populate('customer', 'name');
  const total = await JobRequest.countDocuments(filter);

  // Mark the jobs this technician already quoted
  const myQuotes = await Quote.find({ technician: technician._id, jobRequest: { $in: jobs.map((j) => j._id) } });
  const quotedIds = myQuotes.map((q) => q.jobRequest.toString());

  res.json({
    jobs: jobs.map((job) => ({ ...job.toJSON(), alreadyQuoted: quotedIds.includes(job._id.toString()) })),
    total,
    page,
    pages: Math.ceil(total / limit),
    technician,
  });
};

// GET /api/jobs/:id  (customer owner, technician, admin) - READ one
const getJobById = async (req, res) => {
  const job = await JobRequest.findById(req.params.id)
    .populate('customer', 'name phone')
    .populate({
      path: 'acceptedTechnician',
      select: 'name category ratingAverage ratingCount visitFee photoUrl user',
      populate: { path: 'user', select: 'phone' }, // the technician's phone is in the users collection
    });
  if (!job) return res.status(404).json({ message: 'Job not found' });

  const data = job.toJSON();

  if (req.user.role === 'customer') {
    if (!job.customer || job.customer._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'This is not your job' });
    }
  }

  if (req.user.role === 'technician') {
    const technician = await getMyTechnician(req);
    if (!technician) return res.status(403).json({ message: 'Please create your technician profile first' });

    const isAccepted = job.acceptedTechnician && job.acceptedTechnician._id.equals(technician._id);
    const isOpen = ['Open', 'Quoted'].includes(job.status);
    if (!isAccepted && !isOpen) return res.status(403).json({ message: 'You cannot view this job' });

    // Privacy: only the accepted technician sees the customer's phone and street address
    if (!isAccepted) {
      if (data.customer) delete data.customer.phone;
      delete data.address;
    }
    data.myQuote = await Quote.findOne({ jobRequest: job._id, technician: technician._id });
    data.isMyJob = Boolean(isAccepted);
  }

  res.json(data);
};

// PUT /api/jobs/:id  (customer) - UPDATE, only before a quote is accepted
const updateJob = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (!isOwner(job, req)) return res.status(403).json({ message: 'This is not your job' });
  if (!['Open', 'Quoted'].includes(job.status)) {
    return res.status(400).json({ message: 'You can only edit a job before accepting a quote' });
  }

  Object.assign(job, pick(req.body, JOB_FIELDS));
  await job.save(); // validation runs again
  res.json(job);
};

// PATCH /api/jobs/:id/cancel  (customer owner, or admin)
const cancelJob = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (req.user.role !== 'admin' && !isOwner(job, req)) return res.status(403).json({ message: 'This is not your job' });
  if (!['Open', 'Quoted'].includes(job.status)) {
    return res.status(400).json({ message: 'Only open jobs can be cancelled' });
  }

  job.status = 'Cancelled';
  await job.save();
  await Quote.updateMany({ jobRequest: job._id, status: 'Pending' }, { status: 'Rejected' });
  res.json(job);
};

// PATCH /api/jobs/:id/complete  (customer owner OR the accepted technician)
const completeJob = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });

  if (req.user.role === 'customer' && !isOwner(job, req)) {
    return res.status(403).json({ message: 'This is not your job' });
  }
  if (req.user.role === 'technician') {
    const technician = await getMyTechnician(req);
    if (!technician || !job.acceptedTechnician || !job.acceptedTechnician.equals(technician._id)) {
      return res.status(403).json({ message: 'You are not the technician of this job' });
    }
  }
  if (job.status !== 'Accepted') {
    return res.status(400).json({ message: 'Only accepted jobs can be marked as completed' });
  }

  job.status = 'Completed';
  await job.save();
  res.json(job);
};

// POST /api/jobs/:id/review  (customer) - add the embedded review, then update the rating
const addReview = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (!isOwner(job, req)) return res.status(403).json({ message: 'This is not your job' });
  if (job.status !== 'Completed') return res.status(400).json({ message: 'You can only review a completed job' });
  if (job.review && job.review.rating) return res.status(400).json({ message: 'You already reviewed this job' });

  job.review = { rating: req.body.rating, comment: req.body.comment };
  await job.save();
  await updateTechnicianRating(job.acceptedTechnician);
  res.status(201).json(job);
};

// DELETE /api/jobs/:id  (customer owner before acceptance, or admin)
const deleteJob = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });

  if (req.user.role !== 'admin') {
    if (!isOwner(job, req)) return res.status(403).json({ message: 'This is not your job' });
    if (['Accepted', 'Completed'].includes(job.status)) {
      return res.status(400).json({ message: 'Accepted or completed jobs cannot be deleted' });
    }
  }

  await Quote.deleteMany({ jobRequest: job._id }); // delete the job's quotes too (no orphan data)
  await JobRequest.findByIdAndDelete(job._id);
  if (job.acceptedTechnician && job.review) await updateTechnicianRating(job.acceptedTechnician);

  res.json({ message: 'Job deleted' });
};

// GET /api/jobs/:id/quotes?sort=price|rating|date  (customer owner or admin)
const getJobQuotes = async (req, res) => {
  const job = await JobRequest.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (req.user.role !== 'admin' && !isOwner(job, req)) {
    return res.status(403).json({ message: 'This is not your job' });
  }

  const quotes = await Quote.find({ jobRequest: job._id, status: { $ne: 'Withdrawn' } })
    .populate('technician', 'name category ratingAverage ratingCount visitFee yearsOfExperience photoUrl');

  // Sorted in JavaScript because "rating" belongs to the populated technician
  const sort = req.query.sort || 'price';
  quotes.sort((a, b) => {
    if (sort === 'rating') return (b.technician?.ratingAverage || 0) - (a.technician?.ratingAverage || 0);
    if (sort === 'date') return new Date(a.visitDate) - new Date(b.visitDate);
    return a.price - b.price;
  });

  res.json(quotes);
};

module.exports = {
  createJob, getMyJobs, getOpenJobs, getJobById, updateJob,
  cancelJob, completeJob, addReview, deleteJob, getJobQuotes,
};
