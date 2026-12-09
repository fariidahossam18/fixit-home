module.exports = {
  MONGO_URI: 'mongodb://127.0.0.1:27017/fixithome', // same address as Database.js
  JWT_SECRET: process.env.JWT_SECRET || 'change_this_secret_in_real_projects',
  JWT_EXPIRES_IN: '1d',
  PORT: 5001,
};