// Small helper functions used by the controllers

// Copies only the allowed fields from req.body
// (so a user cannot send things like role, isVerified or ratingAverage)
function pick(body, allowedFields) {
  const result = {};
  allowedFields.forEach((field) => {
    if (body[field] !== undefined) result[field] = body[field];
  });
  return result;
}

// Reads ?page=2&limit=9 from the query string
function getPagination(query, defaultLimit = 10) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

// Makes user text safe to use inside a regular expression search
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Today at 00:00, used for "date cannot be in the past" checks
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

module.exports = { pick, getPagination, escapeRegex, startOfToday };
