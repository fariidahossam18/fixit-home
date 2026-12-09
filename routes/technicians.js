const router = require('express').Router();
const Technician = require('../models/Technician');
const { protect, authorize } = require('../middleware/auth');
const { wrap } = require('../middleware/errorHandler');

const EDITABLE = ['name', 'category', 'bio', 'yearsOfExperience', 'photoUrl', 'serviceAreas', 'visitFee'];
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));

// Public directory: search, filter, sort, limit
// (?category=&area=&search=&minRating=&maxFee=&sort=rating_desc|fee_asc|fee_desc&limit=3)
router.get('/', wrap(async (req, res) => {
  const { category, area, sort, limit, minRating, maxFee } = req.query;
  const search = req.query.search || req.query.q;
  const filter = { isVerified: true, isActive: true };
  if (category) filter.category = category;
  if (area) filter.serviceAreas = area;
  if (search) filter.$text = { $search: search };
  if (minRating) filter.ratingAverage = { $gte: Number(minRating) };
  if (maxFee) filter.visitFee = { $lte: Number(maxFee) };

  let sortBy = { ratingAverage: -1 };
  if (sort === 'fee' || sort === 'fee_asc') sortBy = { visitFee: 1 };
  if (sort === 'fee_desc') sortBy = { visitFee: -1 };

  res.json(await Technician.find(filter).sort(sortBy).limit(Number(limit) || 0));
}));

router.get('/admin/all', protect, authorize('admin'), wrap(async (req, res) => {
  res.json(await Technician.find().sort({ createdAt: -1 }));
}));

router.get('/me', protect, authorize('technician'), wrap(async (req, res) => {
  const t = await Technician.findOne({ user: req.user._id });
  t ? res.json(t) : res.status(404).json({ message: 'No profile yet' });
}));

router.post('/', protect, authorize('technician'), wrap(async (req, res) => {
  res.status(201).json(await Technician.create({ ...pick(req.body, EDITABLE), user: req.user._id }));
}));

router.put('/me', protect, authorize('technician'), wrap(async (req, res) => {
  const t = await Technician.findOneAndUpdate({ user: req.user._id }, pick(req.body, EDITABLE), { new: true, runValidators: true });
  t ? res.json(t) : res.status(404).json({ message: 'No profile yet' });
}));

router.get('/:id', wrap(async (req, res) => {
  const t = await Technician.findById(req.params.id);
  t ? res.json(t) : res.status(404).json({ message: 'Technician not found' });
}));

// Technician edits own profile, OR admin verifies / deactivates
router.patch('/:id', protect, wrap(async (req, res) => {
  const t = await Technician.findById(req.params.id);
  if (!t) return res.status(404).json({ message: 'Technician not found' });

  let updates;
  if (req.user.role === 'admin') {
    updates = pick(req.body, ['isVerified', 'isActive']);
  } else if (req.user.role === 'technician' && String(t.user) === String(req.user._id)) {
    updates = pick(req.body, EDITABLE);
  } else {
    return res.status(403).json({ message: 'Forbidden: not your profile' });
  }

  t.set(updates);
  res.json(await t.save());
}));

router.delete('/:id', protect, authorize('admin'), wrap(async (req, res) => {
  const t = await Technician.findByIdAndDelete(req.params.id);
  t ? res.json({ message: 'Technician deleted' }) : res.status(404).json({ message: 'Technician not found' });
}));

module.exports = router;