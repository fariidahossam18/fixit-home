const Quote = require('../models/Quote');
const JobRequest = require('../models/JobRequest');
const getMyTechnician = require('../utils/getMyTechnician');
const { pick } = require('../utils/helpers');

const QUOTE_FIELDS = ['price', 'estimatedHours', 'message', 'visitDate'];

// If a "Quoted" job has no pending quotes left, it goes back to "Open"
async function reopenIfNoPendingQuotes(jobId) {
  const job = await JobRequest.findById(jobId);
  if (!job || job.status !== 'Quoted') return;
  const pending = await Quote.countDocuments({ jobRequest: jobId, status: 'Pending' });
  if (pending === 0) {
    job.status = 'Open';
    await job.save();
  }
}

// Finds a quote that belongs to the logged-in technician.
// Returns { quote } or { status, message } when something is wrong.
async function findOwnQuote(req) {
  const technician = await getMyTechnician(req);
  if (!technician) return { status: 403, message: 'Please create your technician profile first' };
  const quote = await Quote.findById(req.params.id);
  if (!quote) return { status: 404, message: 'Quote not found' };
  if (!quote.technician.equals(technician._id)) return { status: 403, message: 'This is not your quote' };
  return { quote };
}

// POST /api/quotes  (technician) - CREATE a quote on an open job
const createQuote = async (req, res) => {
  const technician = await getMyTechnician(req);
  if (!technician) return res.status(403).json({ message: 'Please create your technician profile first' });
  if (!technician.isVerified) {
    return res.status(403).json({ message: 'Your account must be verified by an admin before you can send quotes' });
  }
  if (!technician.isActive) return res.status(403).json({ message: 'Your account is deactivated' });

  const job = await JobRequest.findById(req.body.jobRequest);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (!['Open', 'Quoted'].includes(job.status)) return res.status(400).json({ message: 'This job is no longer accepting quotes' });
  if (job.category !== technician.category) return res.status(400).json({ message: 'This job is not in your service category' });
  if (!technician.serviceAreas.includes(job.area)) return res.status(400).json({ message: 'This job is not in your service areas' });

  const quote = new Quote({ ...pick(req.body, QUOTE_FIELDS), jobRequest: job._id, technician: technician._id });
  await quote.save(); // a 2nd quote on the same job -> duplicate key error -> 409

  if (job.status === 'Open') {
    job.status = 'Quoted';
    await job.save();
  }
  res.status(201).json(quote);
};

// GET /api/quotes/mine?status=Pending  (technician) - READ own quotes
const getMyQuotes = async (req, res) => {
  const technician = await getMyTechnician(req);
  if (!technician) return res.status(403).json({ message: 'Please create your technician profile first' });

  const filter = { technician: technician._id };
  if (req.query.status) filter.status = req.query.status;

  const quotes = await Quote.find(filter)
    .sort({ createdAt: -1 })
    .populate({
      path: 'jobRequest',
      select: 'title category area address preferredDate timeWindow status customer',
      populate: { path: 'customer', select: 'name phone' },
    });

  // Privacy: customer phone + address only for accepted quotes
  const data = quotes.map((q) => {
    const obj = q.toJSON();
    if (obj.status !== 'Accepted' && obj.jobRequest) {
      delete obj.jobRequest.address;
      if (obj.jobRequest.customer) delete obj.jobRequest.customer.phone;
    }
    return obj;
  });
  res.json(data);
};

// PUT /api/quotes/:id  (technician) - UPDATE a pending quote
const updateQuote = async (req, res) => {
  const { quote, status, message } = await findOwnQuote(req);
  if (!quote) return res.status(status).json({ message });
  if (quote.status !== 'Pending') return res.status(400).json({ message: 'Only pending quotes can be edited' });

  Object.assign(quote, pick(req.body, QUOTE_FIELDS));
  await quote.save();
  res.json(quote);
};

// PATCH /api/quotes/:id/accept  (customer)
// Accept one quote -> reject all other pending quotes -> the job becomes Accepted
const acceptQuote = async (req, res) => {
  const quote = await Quote.findById(req.params.id);
  if (!quote) return res.status(404).json({ message: 'Quote not found' });

  const job = await JobRequest.findById(quote.jobRequest);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (job.customer.toString() !== req.user.userId) return res.status(403).json({ message: 'This is not your job' });
  if (!['Open', 'Quoted'].includes(job.status)) return res.status(400).json({ message: 'This job already has an accepted quote' });
  if (quote.status !== 'Pending') return res.status(400).json({ message: 'Only pending quotes can be accepted' });

  quote.status = 'Accepted';
  await quote.save();

  await Quote.updateMany(
    { jobRequest: job._id, _id: { $ne: quote._id }, status: 'Pending' },
    { status: 'Rejected' }
  );

  job.status = 'Accepted';
  job.acceptedTechnician = quote.technician;
  await job.save();

  res.json({ message: 'Quote accepted', quote, job });
};

// PATCH /api/quotes/:id/reject  (customer) - reject one pending quote on their job
const rejectQuote = async (req, res) => {
  const quote = await Quote.findById(req.params.id);
  if (!quote) return res.status(404).json({ message: 'Quote not found' });

  const job = await JobRequest.findById(quote.jobRequest);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  if (job.customer.toString() !== req.user.userId) return res.status(403).json({ message: 'This is not your job' });
  if (quote.status !== 'Pending') return res.status(400).json({ message: 'Only pending quotes can be rejected' });

  quote.status = 'Rejected';
  await quote.save();
  await reopenIfNoPendingQuotes(quote.jobRequest);
  res.json(quote);
};

// PATCH /api/quotes/:id/withdraw  (technician)
const withdrawQuote = async (req, res) => {
  const { quote, status, message } = await findOwnQuote(req);
  if (!quote) return res.status(status).json({ message });
  if (quote.status !== 'Pending') return res.status(400).json({ message: 'Only pending quotes can be withdrawn' });

  quote.status = 'Withdrawn';
  await quote.save();
  await reopenIfNoPendingQuotes(quote.jobRequest);
  res.json(quote);
};

// DELETE /api/quotes/:id  (technician) - accepted quotes cannot be deleted
const deleteQuote = async (req, res) => {
  const { quote, status, message } = await findOwnQuote(req);
  if (!quote) return res.status(status).json({ message });
  if (quote.status === 'Accepted') return res.status(400).json({ message: 'Accepted quotes cannot be deleted' });

  await Quote.findByIdAndDelete(quote._id);
  await reopenIfNoPendingQuotes(quote.jobRequest);
  res.json({ message: 'Quote deleted' });
};

module.exports = { createQuote, getMyQuotes, updateQuote, acceptQuote, rejectQuote, withdrawQuote, deleteQuote };
