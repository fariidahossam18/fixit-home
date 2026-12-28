require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') }); // loads .env into process.env
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const technicianRoutes = require('./routes/technicianRoutes');
const jobRoutes = require('./routes/jobRoutes');
const quoteRoutes = require('./routes/quoteRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const port = process.env.PORT || 3000;

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.log('Missing MONGO_URI or JWT_SECRET. Create the .env file (copy .env.example).');
  process.exit(1);
}

// ---------- Database ----------
mongoose.connect(process.env.MONGO_URI);
const connection = mongoose.connection;
connection.on('connected', () => console.log('Connected to MongoDB'));
connection.on('error', (err) => console.log('MongoDB connection error:', err.message));

// ---------- Middleware ----------
// Lets the frontend on Vercel call this API (CLIENT_URL is set on Render)
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json()); // JSON request bodies -> req.body
app.use(express.urlencoded({ extended: true })); // HTML form bodies -> req.body
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`); // logs every request
  next();
});

// ---------- API routes ----------
app.get('/api/health', (req, res) => res.json({ message: 'FixIt Home API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/technicians', technicianRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', notFound); // unknown /api/... route -> 404 JSON

// ---------- React production build (after "npm run build") ----------
const distPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(distPath));
app.get('/*splat', (req, res) => {
  const indexFile = path.join(distPath, 'index.html');
  if (!fs.existsSync(indexFile)) {
    return res.status(404).send('Frontend not built yet. Run "npm run build" (or use "npm run client" on port 3001).');
  }
  res.sendFile(indexFile); // React Router handles the page
});

// ---------- Error handler (must be last) ----------
app.use(errorHandler);

app.listen(port, '0.0.0.0', () => {
  console.log(`FixIt Home server listening on http://localhost:${port}`);
});
