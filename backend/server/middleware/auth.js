const jwt = require('jsonwebtoken');

// AUTHENTICATION: who are you?
// React sends the token in the header:  Authorization: Bearer <token>
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required. Please log in.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      // invalid signature or expired token -> the user is not authenticated
      return res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
    }
    req.user = decoded; // { userId, role } - available to the next middleware / route
    next();
  });
};

// AUTHORIZATION: what are you allowed to do?
// Example: router.post('/', authenticateToken, authorizeRole('customer'), createJob)
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions' });
    }
    next();
  };
};

module.exports = { authenticateToken, authorizeRole };
