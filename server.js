const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const authRoutes = require('./routes/auth');
const { protect, authorize } = require('./middleware/auth');
const cors = require('cors');
const { errorHandler } = require('./middleware/errorHandler');
const { MONGO_URI, PORT } = require('./config');

const app = express();
app.use(cors()); // lets the React app (another port) call this API
app.use(express.json());

// Public routes
app.get('/', (req, res) => res.json({ message: 'FixIt Home API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/technicians', require('./routes/technicians'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/quotes', require('./routes/quotes'));

// Protected routes (examples)
app.get('/api/admin/users', protect, authorize('admin'), async (req, res) => {
  const users = await User.find().select('name email role');
  res.json({ count: users.length, users });
});

app.get('/api/technician/dashboard', protect, authorize('technician'), (req, res) => {
  res.json({ message: `Welcome technician ${req.user.name}` });
});

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

async function start() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB:', mongoose.connection.name);

  // Create a default admin once, so admin-only routes can be tested
  const existing = await User.findOne({ email: 'admin@fixit.com' });
  if (!existing) {
    const passwordHash = await bcrypt.hash('Admin1234', 10);
    await User.create({ name: 'Admin User', email: 'admin@fixit.com', phone: '01000000000', role: 'admin', passwordHash });
    console.log('Default admin created: admin@fixit.com / Admin1234');
  }

  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}

start().catch((err) => { console.error('Fatal error:', err); process.exit(1); });