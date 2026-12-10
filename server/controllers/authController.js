const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// At least 8 characters, with at least one letter and one number
const STRONG_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Creates a signed JWT. The payload holds the user id and role.
function createToken(user) {
  return jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

// POST /api/auth/register  (public)
const register = async (req, res) => {
  const { name, email, password, phone, role, area, street } = req.body;

  if (!name || !email || !password || !phone) {
    return res.status(400).json({ message: 'Name, email, password and phone are required' });
  }
  if (!STRONG_PASSWORD.test(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters and contain letters and numbers' });
  }
  if (role && !['customer', 'technician'].includes(role)) {
    return res.status(400).json({ message: 'You can only register as a customer or a technician' });
  }

  const cleanEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  // Never save the plain password - save its bcrypt hash (10 = salt rounds)
  const passwordHash = await bcrypt.hash(password, 10);

  const user = new User({
    name,
    email: cleanEmail,
    passwordHash,
    phone,
    role: role || 'customer',
    address: { area: area || undefined, street: street || undefined },
  });
  await user.save(); // Mongoose validation runs here

  res.status(201).json({ message: 'Account created', token: createToken(user), user });
};

// POST /api/auth/login  (public)
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  // passwordHash has select:false in the schema, so we ask for it explicitly
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ message: 'Login successful', token: createToken(user), user });
};

// POST /api/auth/logout  (logged in)
// JWT is stateless: React deletes the token. The server only confirms.
const logout = async (req, res) => {
  res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me  (logged in)
const getMe = async (req, res) => {
  const user = await User.findById(req.user.userId);
  // token is valid but the account was deleted (e.g. after npm run seed) -> not authenticated
  if (!user) return res.status(401).json({ message: 'Your account no longer exists. Please log in again.' });
  res.json(user);
};

// PUT /api/auth/me  (logged in) - update own account details
const updateMe = async (req, res) => {
  const user = await User.findById(req.user.userId);
  // token is valid but the account was deleted (e.g. after npm run seed) -> not authenticated
  if (!user) return res.status(401).json({ message: 'Your account no longer exists. Please log in again.' });

  const { name, phone, area, street } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (area !== undefined) user.address.area = area || undefined;
  if (street !== undefined) user.address.street = street || undefined;

  await user.save();
  res.json(user);
};

module.exports = { register, login, logout, getMe, updateMe };
