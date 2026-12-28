// Fills the database with demo data:  npm run seed
// WARNING: deletes all existing data in the database first.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Technician = require('./models/Technician');
const JobRequest = require('./models/JobRequest');
const Quote = require('./models/Quote');
const updateTechnicianRating = require('./utils/updateTechnicianRating');

const PASSWORD = process.env.SEED_PASSWORD || 'Password123';

// date helper: days from today (negative = in the past)
function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected. Clearing old data...');
  await Promise.all([User.deleteMany(), Technician.deleteMany(), JobRequest.deleteMany(), Quote.deleteMany()]);

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  // ---------- Users ----------
  const [admin, mona, karim, salma] = await User.create([
    { name: 'Admin', email: 'admin@fixit.com', passwordHash, phone: '01000000000', role: 'admin' },
    { name: 'Mona Adel', email: 'mona@test.com', passwordHash, phone: '01011111111', role: 'customer', address: { area: 'Maadi', street: '12 Road 9' } },
    { name: 'Karim Fathy', email: 'karim@test.com', passwordHash, phone: '01022222222', role: 'customer', address: { area: 'Nasr City', street: '5 Makram Ebeid' } },
    { name: 'Salma Nabil', email: 'salma@test.com', passwordHash, phone: '01033333333', role: 'customer', address: { area: 'New Cairo', street: '90th Street' } },
  ]);

  const techData = [
    { name: 'Ahmed Samir', email: 'ahmed@test.com', phone: '01044444444', category: 'Plumbing', serviceAreas: ['Maadi', 'Nasr City', 'Downtown'], visitFee: 150, yearsOfExperience: 8, bio: 'Leak repair, water heaters and full bathroom plumbing.', isVerified: true },
    { name: 'Omar Hassan', email: 'omar@test.com', phone: '01055555555', category: 'Plumbing', serviceAreas: ['Maadi', 'New Cairo'], visitFee: 200, yearsOfExperience: 12, bio: 'Pipe replacement, kitchen sinks and leak detection.', isVerified: true },
    { name: 'Youssef Ali', email: 'youssef@test.com', phone: '01066666666', category: 'Electrical', serviceAreas: ['Nasr City', 'Heliopolis', 'New Cairo'], visitFee: 180, yearsOfExperience: 6, bio: 'Wiring, circuit breakers, lighting installation.', isVerified: true },
    { name: 'Mahmoud Reda', email: 'mahmoud@test.com', phone: '01077777777', category: 'AC Repair', serviceAreas: ['Maadi', 'Zamalek', 'Dokki'], visitFee: 250, yearsOfExperience: 10, bio: 'AC cleaning, gas refill and installation for all brands.', isVerified: true },
    { name: 'Hany Mostafa', email: 'hany@test.com', phone: '01088888888', category: 'Carpentry', serviceAreas: ['New Cairo', '6th of October'], visitFee: 120, yearsOfExperience: 15, bio: 'Furniture repair, doors, kitchen cabinets.', isVerified: true },
    { name: 'Tarek Said', email: 'tarek@test.com', phone: '01099999999', category: 'Painting', serviceAreas: ['Sheikh Zayed', '6th of October'], visitFee: 100, yearsOfExperience: 3, bio: 'New painter waiting for admin verification.', isVerified: false },
  ];

  const technicians = [];
  for (const t of techData) {
    const user = await User.create({ name: t.name, email: t.email, passwordHash, phone: t.phone, role: 'technician' });
    const profile = await Technician.create({
      user: user._id, name: t.name, category: t.category, serviceAreas: t.serviceAreas,
      visitFee: t.visitFee, yearsOfExperience: t.yearsOfExperience, bio: t.bio, isVerified: t.isVerified,
    });
    technicians.push(profile);
  }
  const [ahmed, omar, youssef, mahmoud, hany] = technicians;

  // ---------- Jobs ----------
  // Open job with two pending quotes (good for demoing "accept a quote")
  const leakJob = await JobRequest.create({
    customer: mona._id, category: 'Plumbing', title: 'Kitchen sink leaking',
    description: 'Water is leaking under the kitchen sink, the cabinet floor is getting wet.',
    area: 'Maadi', address: '12 Road 9, Apt 4', preferredDate: daysFromNow(3), timeWindow: 'Morning', status: 'Quoted',
  });
  await Quote.create([
    { jobRequest: leakJob._id, technician: ahmed._id, price: 350, estimatedHours: 2, message: 'I can replace the pipe and seal it.', visitDate: daysFromNow(3) },
    { jobRequest: leakJob._id, technician: omar._id, price: 420, estimatedHours: 1.5, message: 'Includes new trap and hoses.', visitDate: daysFromNow(4) },
  ]);

  // Open job without quotes
  await JobRequest.create({
    customer: karim._id, category: 'Electrical', title: 'Install 4 ceiling lights',
    description: 'Need 4 LED ceiling lights installed in the living room. Lights are already bought.',
    area: 'Nasr City', preferredDate: daysFromNow(5), timeWindow: 'Evening',
  });
  await JobRequest.create({
    customer: salma._id, category: 'Plumbing', title: 'Water heater not heating',
    description: 'The electric water heater turns on but the water stays cold.',
    area: 'New Cairo', preferredDate: daysFromNow(2), timeWindow: 'Afternoon',
  });

  // Accepted job (in progress)
  const acJob = await JobRequest.create({
    customer: mona._id, category: 'AC Repair', title: 'AC needs cleaning and gas',
    description: 'Bedroom AC is blowing warm air.', area: 'Maadi', address: '12 Road 9, Apt 4',
    preferredDate: daysFromNow(1), timeWindow: 'Afternoon', status: 'Accepted', acceptedTechnician: mahmoud._id,
  });
  await Quote.create({ jobRequest: acJob._id, technician: mahmoud._id, price: 600, estimatedHours: 2, message: 'Cleaning + gas refill.', visitDate: daysFromNow(1), status: 'Accepted' });

  // Completed jobs with reviews (dates in the past -> skip the "not in the past" validation)
  const pastJobs = [
    { customer: karim, tech: ahmed, category: 'Plumbing', area: 'Nasr City', title: 'Bathroom tap replacement', rating: 5, comment: 'Very professional and on time.' },
    { customer: mona, tech: ahmed, category: 'Plumbing', area: 'Maadi', title: 'Toilet flush repair', rating: 4, comment: 'Good work, a bit late.' },
    { customer: salma, tech: omar, category: 'Plumbing', area: 'New Cairo', title: 'Leak behind the wall', rating: 5, comment: 'Found the leak quickly.' },
    { customer: karim, tech: youssef, category: 'Electrical', area: 'Nasr City', title: 'Breaker keeps tripping', rating: 4, comment: 'Fixed the problem, fair price.' },
    { customer: salma, tech: hany, category: 'Carpentry', area: 'New Cairo', title: 'Fix wardrobe door', rating: 5, comment: 'Excellent carpenter.' },
    { customer: mona, tech: mahmoud, category: 'AC Repair', area: 'Maadi', title: 'Living room AC installation', rating: 3, comment: 'Installation fine but left a mess.' },
  ];
  for (const [i, j] of pastJobs.entries()) {
    const job = new JobRequest({
      customer: j.customer._id, category: j.category, title: j.title, description: `${j.title} - completed job.`,
      area: j.area, preferredDate: daysFromNow(-10 - i), timeWindow: 'Morning', status: 'Completed',
      acceptedTechnician: j.tech._id, review: { rating: j.rating, comment: j.comment, createdAt: daysFromNow(-8 - i) },
    });
    await job.save({ validateBeforeSave: false });
    const quote = new Quote({ jobRequest: job._id, technician: j.tech._id, price: 300 + i * 50, estimatedHours: 2, visitDate: daysFromNow(-10 - i), status: 'Accepted' });
    await quote.save({ validateBeforeSave: false });
  }

  for (const t of technicians) await updateTechnicianRating(t._id);

  console.log('Seed done. All accounts use the password:', PASSWORD);
  console.log('  admin@fixit.com (admin)');
  console.log('  mona@test.com, karim@test.com, salma@test.com (customers)');
  console.log('  ahmed@test.com, omar@test.com, youssef@test.com, mahmoud@test.com, hany@test.com (technicians)');
  console.log('  tarek@test.com (technician, NOT verified yet)');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
