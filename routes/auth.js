const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { protect, tokenBlacklist } = require('../middleware/auth');

const router = express.Router();

// Password strength: 8+ characters, letters and numbers
const isStrongPassword = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, address: u.address });

// ---------- REGISTER ----------
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, role, address } = req.body;

    if (!isStrongPassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters and contain letters and numbers' });
    }

    // Anyone can register as customer or technician; admin accounts cannot be self-registered
    const safeRole = role === 'technician' ? 'technician' : 'customer';

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, phone, address, role: safeRole, passwordHash });

    res.status(201).json({ message: 'Registered successfully', user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email is already registered' });
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: 'Validation failed', errors: Object.values(err.errors).map((e) => e.message) });
    }
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ---------- LOGIN ----------
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');
    const ok = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.status(200).json({ message: 'Login successful', token, user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// ---------- LOGOUT ----------
router.post('/logout', protect, (req, res) => {
  tokenBlacklist.add(req.token); // this token can no longer be used
  res.status(200).json({ message: 'Logged out successfully' });
});

// ---------- CURRENT USER (protected) ----------
router.get('/me', protect, (req, res) => {
  res.status(200).json({ user: publicUser(req.user) });
});

module.exports = router;