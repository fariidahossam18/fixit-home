const router = require('express').Router();
const Job = require('../models/JobRequest');
const Quote = require('../models/Quote');
const Technician = require('../models/Technician');
const { protect, authorize } = require('../middleware/auth');
const { wrap } = require('../middleware/errorHandler');

const EDITABLE = ['category', 'title', 'description', 'area', 'address', 'preferredDate', 'timeWindow', 'photos'];
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

// Loads a job and checks the logged-in customer owns it (sends 404/403 itself)
async function ownJob(req, res) {
  const job = await Job.findById(req.params.id);
  if (!job) { res.status(404).json({ message: 'Job not found' }); return null; }
  if (String(job.customer) !== String(req.user._id)) { res.status(403).json({ message: 'Not your job' }); return null; }
  return job;
}

// Customer: own jobs | Technician: open jobs matching category + areas | Admin: all
router.get('/', protect, wrap(async (req, res) => {
  const { role, _id } = req.user;
  let filter = {};
  if (role === 'customer') filter = { customer: _id };
  if (role === 'technician') {
    const t = await Technician.findOne({ user: _id });
    if (!t) return res.json([]);
    filter = { category: t.category, area: { $in: t.serviceAreas }, status: { $in: ['Open', 'Quoted'] } };
  } else if (req.query.status) filter.status = req.query.status;
  res.json(await Job.find(filter).sort({ createdAt: -1 }));
}));

router.post('/', protect, authorize('customer'), wrap(async (req, res) => {
  res.status(201).json(await Job.create({ ...pick(req.body, EDITABLE), customer: req.user._id }));
}));

router.get('/:id/quotes', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  res.json(await Quote.find({ jobRequest: job._id }).populate('technician', 'name visitFee ratingAverage ratingCount').sort({ price: 1 }));
}));

router.put('/:id', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (job.status !== 'Open') return res.status(409).json({ message: 'Only open jobs can be edited' });
  job.set(pick(req.body, EDITABLE));
  res.json(await job.save());
}));

// Accept one quote -> the other pending quotes are rejected
router.patch('/:id/accept', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (!['Open', 'Quoted'].includes(job.status)) return res.status(409).json({ message: 'Job cannot accept a quote now' });
  const quote = await Quote.findOne({ _id: req.body.quoteId, jobRequest: job._id, status: 'Pending' });
  if (!quote) return res.status(404).json({ message: 'Pending quote not found' });
  quote.status = 'Accepted'; await quote.save();
  await Quote.updateMany({ jobRequest: job._id, _id: { $ne: quote._id }, status: 'Pending' }, { status: 'Rejected' });
  job.status = 'Accepted'; job.acceptedTechnician = quote.technician;
  res.json(await job.save());
}));

router.patch('/:id/complete', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (job.status !== 'Accepted') return res.status(409).json({ message: 'Only accepted jobs can be completed' });
  job.status = 'Completed';
  res.json(await job.save());
}));

router.patch('/:id/cancel', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (!['Open', 'Quoted'].includes(job.status)) return res.status(409).json({ message: 'Job cannot be cancelled now' });
  job.status = 'Cancelled'; await job.save();
  await Quote.updateMany({ jobRequest: job._id, status: 'Pending' }, { status: 'Rejected' });
  res.json(job);
}));

// Review a completed job -> technician rating is recalculated
router.post('/:id/review', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (job.status !== 'Completed') return res.status(409).json({ message: 'Only completed jobs can be reviewed' });
  if (job.review) return res.status(409).json({ message: 'Job already reviewed' });
  job.review = { rating: req.body.rating, comment: req.body.comment };
  await job.save();
  const t = await Technician.findById(job.acceptedTechnician);
  if (t) {
    t.ratingAverage = (t.ratingAverage * t.ratingCount + job.review.rating) / (t.ratingCount + 1);
    t.ratingCount += 1; await t.save();
  }
  res.status(201).json(job);
}));

router.delete('/:id', protect, authorize('customer'), wrap(async (req, res) => {
  const job = await ownJob(req, res); if (!job) return;
  if (!['Open', 'Cancelled'].includes(job.status)) return res.status(409).json({ message: 'Only open or cancelled jobs can be deleted' });
  await Quote.deleteMany({ jobRequest: job._id });
  await job.deleteOne();
  res.json({ message: 'Job deleted' });
}));

module.exports = router;