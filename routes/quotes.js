const router = require('express').Router();
const Quote = require('../models/Quote');
const Job = require('../models/JobRequest');
const Technician = require('../models/Technician');
const { protect, authorize } = require('../middleware/auth');
const { wrap } = require('../middleware/errorHandler');

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
const EDITABLE = ['price', 'estimatedHours', 'message', 'visitDate'];

// Loads a quote and checks it belongs to the logged-in technician
async function ownQuote(req, res) {
  const tech = await Technician.findOne({ user: req.user._id });
  const quote = tech && (await Quote.findOne({ _id: req.params.id, technician: tech._id }));
  if (!quote) { res.status(404).json({ message: 'Quote not found' }); return null; }
  return quote;
}

router.post('/', protect, authorize('technician'), wrap(async (req, res) => {
  const tech = await Technician.findOne({ user: req.user._id });
  if (!tech) return res.status(400).json({ message: 'Create your technician profile first' });
  const quote = await Quote.create({ ...pick(req.body, ['jobRequest', ...EDITABLE]), technician: tech._id });
  await Job.updateOne({ _id: quote.jobRequest, status: 'Open' }, { status: 'Quoted' });
  res.status(201).json(quote);
}));

router.get('/mine', protect, authorize('technician'), wrap(async (req, res) => {
  const tech = await Technician.findOne({ user: req.user._id });
  if (!tech) return res.json([]);
  res.json(await Quote.find({ technician: tech._id }).populate('jobRequest', 'title status area').sort({ createdAt: -1 }));
}));

router.get('/admin/all', protect, authorize('admin'), wrap(async (req, res) => res.json(await Quote.find().sort({ createdAt: -1 }))));

router.put('/:id', protect, authorize('technician'), wrap(async (req, res) => {
  const quote = await ownQuote(req, res); if (!quote) return;
  if (quote.status !== 'Pending') return res.status(409).json({ message: 'Only pending quotes can be edited' });
  quote.set(pick(req.body, EDITABLE));
  res.json(await quote.save());
}));

router.patch('/:id/withdraw', protect, authorize('technician'), wrap(async (req, res) => {
  const quote = await ownQuote(req, res); if (!quote) return;
  if (quote.status !== 'Pending') return res.status(409).json({ message: 'Only pending quotes can be withdrawn' });
  quote.status = 'Withdrawn';
  res.json(await quote.save());
}));

router.delete('/:id', protect, authorize('technician'), wrap(async (req, res) => {
  const quote = await ownQuote(req, res); if (!quote) return;
  if (quote.status !== 'Pending') return res.status(409).json({ message: 'Only pending quotes can be deleted' });
  await quote.deleteOne();
  res.json({ message: 'Quote deleted' });
}));

module.exports = router;