// Unknown API route -> 404
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Error-handling middleware: it has 4 arguments (err, req, res, next).
// Express 5 sends errors thrown inside async route handlers here automatically.
const errorHandler = (err, req, res, next) => {
  console.log('Error:', err.name, '-', err.message);

  // Mongoose schema validation failed (required, min, max, enum, match ...)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join('. '), errors: messages });
  }

  // Mongoose could not convert a value, e.g. /api/jobs/123 is not a valid ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }

  // Unique index violated (duplicate key)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    let message = `Duplicate value for ${field}`;
    if (field === 'email') message = 'An account with this email already exists';
    if (field === 'jobRequest') message = 'You already sent a quote for this job';
    if (field === 'user') message = 'You already have a technician profile';
    return res.status(409).json({ message });
  }

  // Broken JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }

  // Anything else: we don't show internal details to the user
  res.status(500).json({ message: 'Something went wrong on the server' });
};

module.exports = { notFound, errorHandler };
