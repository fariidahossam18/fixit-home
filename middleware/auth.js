const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET } = require('../config');

// Tokens that were logged out (kept in memory)
const tokenBlacklist = new Set();

// AUTHENTICATION: is the user logged in? (401 if not)
async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authenticated: token missing' });
    }
    const token = header.split(' ')[1];

    if (tokenBlacklist.has(token)) {
      return res.status(401).json({ message: 'Token is no longer valid (logged out)' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Not authenticated: invalid or expired token' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'Not authenticated: user no longer exists' });

    req.user = user;
    req.token = token;
    next();
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
}

// AUTHORIZATION: does the user have the right role? (403 if not)
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: `Forbidden: requires role ${roles.join(' or ')}` });
  }
  next();
};

module.exports = { protect, authorize, tokenBlacklist };