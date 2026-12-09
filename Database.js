const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Technician = require('./models/Technician');
const JobRequest = require('./models/JobRequest');
const Quote = require('./models/Quote');

const MONGO_URI = 'mongodb://127.0.0.1:27017/fixithome'; // or your Atlas URI
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
const title = (t) => console.log(`\n=========== ${t} ===========`);
const showErrors = (e) =>
  e.errors ? Object.values(e.errors).forEach((x) => console.log('  Error:', x.message)) : console.log('  Error:', e.message);

// Password strength: 8+ characters, letters and numbers
const isStrong = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

// Registration: checks strength, then stores only the bcrypt hash
async function registerUser(data, plainPassword) {
  if (!isStrong(plainPassword)) throw new Error('Weak password: use 8+ characters with letters and numbers');
  const passwordHash = await bcrypt.hash(plainPassword, 10);
  return User.create({ ...data, passwordHash });
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB:', mongoose.connection.name);

  // Start clean so the script can be re-run
  await Promise.all([User.deleteMany({}), Technician.deleteMany({}), JobRequest.deleteMany({}), Quote.deleteMany({})]);
  await Promise.all([User.init(), Technician.init(), JobRequest.init(), Quote.init()]); // build indexes

  // ======================================================
  // USERS
  // ======================================================
  title('USERS: CREATE (register)');
  try { await registerUser({ name: 'Weak Pass', email: 'weak@mail.com', phone: '01000000001' }, 'abc'); }
  catch (e) { showErrors(e); }
  try { await registerUser({ name: 'A', email: 'bad-email', phone: '123' }, 'Passw0rd123'); }
  catch (e) { showErrors(e); }

  const admin = await registerUser({ name: 'Admin User', email: 'admin@fixit.com', phone: '01000000000', role: 'admin' }, 'Passw0rd123');
  const customer = await registerUser({ name: 'Sara Ahmed', email: 'sara@mail.com', phone: '01111111111', address: { area: 'Nasr City', street: '10 Abbas El Akkad St' } }, 'Passw0rd123');
  const techUser1 = await registerUser({ name: 'Omar Hassan', email: 'omar@mail.com', phone: '01222222222', role: 'technician' }, 'Passw0rd123');
  const techUser2 = await registerUser({ name: 'Karim Adel', email: 'karim@mail.com', phone: '01233333333', role: 'technician' }, 'Passw0rd123');
  const techUser3 = await registerUser({ name: 'Youssef Nabil', email: 'youssef@mail.com', phone: '01244444444', role: 'technician' }, 'Passw0rd123');
  const tempUser = await registerUser({ name: 'Temp Painter', email: 'temp@mail.com', phone: '01255555555', role: 'technician' }, 'Passw0rd123');
  console.log('Registered:', [admin, customer, techUser1, techUser2, techUser3, tempUser].map((u) => `${u.name} (${u.role})`).join(', '));

  try { await registerUser({ name: 'Duplicate', email: 'sara@mail.com', phone: '01000000009' }, 'Passw0rd123'); }
  catch (e) { console.log('  Duplicate email blocked (code', e.code + ')'); }

  title('USERS: READ');
  const myProfile = await User.findById(customer._id);
  console.log('Own profile:', myProfile.name, '|', myProfile.email, '|', myProfile.address.area);
  console.log('passwordHash visible in normal query?', myProfile.passwordHash !== undefined);
  const allUsers = await User.find().select('name role').sort({ name: 1 });
  console.log('Admin lists all users:', allUsers.map((u) => `${u.name} [${u.role}]`).join(', '));

  title('USERS: UPDATE (edit own profile)');
  const editedUser = await User.findByIdAndUpdate(customer._id, { phone: '01199999999', 'address.street': '25 Mostafa El Nahas St' }, { new: true, runValidators: true });
  console.log('Updated phone:', editedUser.phone, '| street:', editedUser.address.street);

  // ======================================================
  // TECHNICIANS
  // ======================================================
  title('TECHNICIANS: CREATE (technician creates profile)');
  const tech1 = await Technician.create({ user: techUser1._id, name: 'Omar Hassan', category: 'Plumbing', bio: 'Experienced plumber', yearsOfExperience: 8, serviceAreas: ['Nasr City', 'Maadi'], visitFee: 150 });
  const tech2 = await Technician.create({ user: techUser2._id, name: 'Karim Adel', category: 'Plumbing', bio: 'Pipes and leaks specialist', yearsOfExperience: 5, serviceAreas: ['Nasr City', 'New Cairo'], visitFee: 120 });
  const tech3 = await Technician.create({ user: techUser3._id, name: 'Youssef Nabil', category: 'Plumbing', bio: 'Bathroom and kitchen plumbing', yearsOfExperience: 3, serviceAreas: ['Nasr City'], visitFee: 180 });
  const tempTech = await Technician.create({ user: tempUser._id, name: 'Temp Painter', category: 'Painting', serviceAreas: ['Maadi'], visitFee: 100 });
  console.log('Profiles created:', [tech1, tech2, tech3, tempTech].map((t) => `${t.name} (${t.category})`).join(', '));
  try { await Technician.create({ user: new mongoose.Types.ObjectId(), name: 'No Areas', category: 'Plumbing', serviceAreas: [], visitFee: 100 }); }
  catch (e) { showErrors(e); }

  title('TECHNICIANS: UPDATE (admin verifies / deactivates, technician edits own profile)');
  await Technician.updateMany({ _id: { $in: [tech1._id, tech2._id, tech3._id, tempTech._id] } }, { isVerified: true });
  console.log('Admin verified all 4 technicians');
  await Technician.findByIdAndUpdate(tempTech._id, { isActive: false });
  console.log('Admin deactivated Temp Painter');
  const edited = await Technician.findByIdAndUpdate(tech1._id, { bio: 'Experienced plumber, 8 years, same-day visits', visitFee: 140 }, { new: true, runValidators: true });
  console.log('Omar edited his profile: visitFee =', edited.visitFee, '| bio =', edited.bio);

  title('TECHNICIANS: READ (public directory: search, filter, sort)');
  const directory = await Technician.find({ category: 'Plumbing', serviceAreas: 'Nasr City', isVerified: true, isActive: true }).sort({ ratingAverage: -1, visitFee: 1 });
  console.log('Directory (Plumbing, Nasr City, sorted by rating then fee):', directory.map((t) => `${t.name} ${t.visitFee} EGP`).join(' | '));
  const searchResult = await Technician.find({ $text: { $search: 'leaks' } });
  console.log('Text search "leaks":', searchResult.map((t) => t.name).join(', '));
  const activeCount = await Technician.countDocuments({ isActive: true });
  console.log('Active technicians visible to customers:', activeCount, '(deactivated one is hidden)');

  // ======================================================
  // JOB REQUESTS
  // ======================================================
  title('JOB REQUESTS: CREATE (customer posts jobs)');
  const job = await JobRequest.create({ customer: customer._id, category: 'Plumbing', title: 'Leaking kitchen sink', description: 'Water leaks under the sink.', area: 'Nasr City', address: '25 Mostafa El Nahas St', preferredDate: daysFromNow(2), timeWindow: 'Morning', photos: ['https://example.com/leak.jpg'] });
  const job2 = await JobRequest.create({ customer: customer._id, category: 'Plumbing', title: 'Bathroom tap replacement', description: 'Replace two old taps.', area: 'Nasr City', preferredDate: daysFromNow(4), timeWindow: 'Evening' });
  const job3 = await JobRequest.create({ customer: customer._id, category: 'Electrical', title: 'Temp job to delete', description: 'Will be deleted.', area: 'Maadi', preferredDate: daysFromNow(6), timeWindow: 'Afternoon' });
  console.log('Jobs posted:', [job, job2, job3].map((j) => `${j.title} [${j.status}]`).join(', '));
  try { await JobRequest.create({ customer: customer._id, category: 'Plumbing', title: 'Past date', description: 'x', area: 'Nasr City', preferredDate: daysFromNow(-3), timeWindow: 'Morning' }); }
  catch (e) { showErrors(e); }
  try { await JobRequest.create({ customer: customer._id, category: 'Plumbing', title: 'Too many photos', description: 'x', area: 'Nasr City', preferredDate: daysFromNow(3), timeWindow: 'Morning', photos: ['1', '2', '3', '4', '5', '6'] }); }
  catch (e) { showErrors(e); }

  title('JOB REQUESTS: READ');
  const myJobs = await JobRequest.find({ customer: customer._id }).populate('customer', 'name phone');
  console.log('Customer sees own jobs:', myJobs.map((j) => j.title).join(', '), '| owner phone:', myJobs[0].customer.phone);
  const board = await JobRequest.find({ category: { $in: [tech1.category] }, area: { $in: tech1.serviceAreas }, status: 'Open' });
  console.log('Open-jobs board for Omar (Plumbing in his areas):', board.map((j) => j.title).join(', '));
  console.log('Admin sees all jobs:', await JobRequest.countDocuments());

  title('JOB REQUESTS: UPDATE (customer edits an open job)');
  const editedJob = await JobRequest.findByIdAndUpdate(job._id, { description: 'Water leaks under the sink and the pipe is rusty.' }, { new: true, runValidators: true });
  console.log('Edited description:', editedJob.description);

  // ======================================================
  // QUOTES
  // ======================================================
  title('QUOTES: CREATE (technicians send quotes)');
  // A deactivated technician cannot send quotes
  try { await Quote.create({ jobRequest: job._id, technician: tempTech._id, price: 200, visitDate: daysFromNow(3) }); }
  catch (e) { showErrors(e); }
  const q1 = await Quote.create({ jobRequest: job._id, technician: tech1._id, price: 300, estimatedHours: 2, message: 'I can fix it in one visit.', visitDate: daysFromNow(3) });
  const q2 = await Quote.create({ jobRequest: job._id, technician: tech2._id, price: 250, estimatedHours: 3, message: 'Available any morning.', visitDate: daysFromNow(3) });
  const q3 = await Quote.create({ jobRequest: job._id, technician: tech3._id, price: 400, estimatedHours: 2, visitDate: daysFromNow(4) });
  await JobRequest.findByIdAndUpdate(job._id, { status: 'Quoted' });
  console.log('3 quotes created, job status -> Quoted');
  try { await Quote.create({ jobRequest: job._id, technician: tech1._id, price: 200, visitDate: daysFromNow(3) }); }
  catch (e) { console.log('  Duplicate quote blocked (code', e.code + '): one quote per technician per job'); }

  title('QUOTES: READ');
  const quotesOnJob = await Quote.find({ jobRequest: job._id }).populate('technician', 'name visitFee ratingAverage').sort({ price: 1 });
  quotesOnJob.forEach((q) => console.log(`  Customer sees: ${q.technician.name} - ${q.price} EGP (${q.status})`));
  const omarQuotes = await Quote.find({ technician: tech1._id }).populate('jobRequest', 'title');
  console.log('Omar sees his own quotes:', omarQuotes.map((q) => `${q.jobRequest.title} - ${q.price} EGP`).join(', '));

  title('QUOTES: UPDATE (edit pending quote, withdraw, accept)');
  const editedQuote = await Quote.findOneAndUpdate({ _id: q1._id, status: 'Pending' }, { price: 280, message: 'Updated price, one visit.' }, { new: true, runValidators: true });
  console.log('Omar edited his pending quote: price =', editedQuote.price);
  await Quote.findByIdAndUpdate(q3._id, { status: 'Withdrawn' });
  console.log('Youssef withdrew his quote -> Withdrawn');

  // Customer accepts q2 -> other PENDING quotes on the same job are rejected
  await Quote.findByIdAndUpdate(q2._id, { status: 'Accepted' });
  await Quote.updateMany({ jobRequest: job._id, _id: { $ne: q2._id }, status: 'Pending' }, { status: 'Rejected' });
  await JobRequest.findByIdAndUpdate(job._id, { status: 'Accepted', acceptedTechnician: tech2._id });
  console.log("Karim's quote Accepted, Omar's quote Rejected, job -> Accepted");

  title('QUOTES: DELETE (technician deletes own pending quote)');
  const q4 = await Quote.create({ jobRequest: job2._id, technician: tech3._id, price: 350, visitDate: daysFromNow(5) });
  const deletedQuote = await Quote.findOneAndDelete({ _id: q4._id, technician: tech3._id, status: 'Pending' });
  console.log('Youssef deleted his pending quote on job 2. Exists?', !!(await Quote.findById(q4._id)), '| deleted price was', deletedQuote.price);

  // ======================================================
  // JOB REQUESTS: complete + review, cancel, delete
  // ======================================================
  title('JOB REQUESTS: UPDATE (complete + review) and rating update');
  try {
    await JobRequest.create({ customer: customer._id, category: 'Painting', title: 'Paint bedroom', description: 'Two coats', area: 'Nasr City', preferredDate: daysFromNow(5), timeWindow: 'Evening', review: { rating: 4 } });
  } catch (e) { showErrors(e); }

  const doneJob = await JobRequest.findById(job._id);
  doneJob.status = 'Completed';
  doneJob.review = { rating: 5, comment: 'Fast and professional!' };
  await doneJob.save();
  console.log('Job -> Completed, review:', doneJob.review.rating, 'stars -', doneJob.review.comment);
  try { doneJob.review.rating = 9; await doneJob.save(); }
  catch (e) { showErrors(e); }

  const t = await Technician.findById(tech2._id);
  t.ratingAverage = (t.ratingAverage * t.ratingCount + 5) / (t.ratingCount + 1);
  t.ratingCount += 1;
  await t.save();
  console.log(`Karim rating updated: ${t.ratingAverage} (${t.ratingCount} review)`);

  title('JOB REQUESTS: CANCEL and DELETE');
  await JobRequest.findOneAndUpdate({ _id: job2._id, status: 'Open' }, { status: 'Cancelled' });
  console.log('Customer cancelled job 2 -> status Cancelled');
  await JobRequest.findOneAndDelete({ _id: job3._id, customer: customer._id, status: 'Open' });
  console.log('Customer deleted job 3. Exists?', !!(await JobRequest.findById(job3._id)));

  // ======================================================
  // ADMIN DELETES (technician + user account)
  // ======================================================
  title('ADMIN: DELETE technician and user account');
  await Technician.findByIdAndDelete(tempTech._id);
  console.log('Admin deleted technician profile "Temp Painter". Exists?', !!(await Technician.findById(tempTech._id)));
  await User.findByIdAndDelete(tempUser._id);
  console.log('Admin deleted user account "Temp Painter". Exists?', !!(await User.findById(tempUser._id)));

  // ======================================================
  title('FINAL DATABASE SUMMARY');
  console.log('users:', await User.countDocuments(), '| technicians:', await Technician.countDocuments(), '| jobRequests:', await JobRequest.countDocuments(), '| quotes:', await Quote.countDocuments());
  const finalQuotes = await Quote.find().populate('technician', 'name');
  finalQuotes.forEach((q) => console.log(`  Quote by ${q.technician.name}: ${q.price} EGP -> ${q.status}`));

  await mongoose.disconnect();
  console.log('\nDisconnected.');
}

main().catch((err) => { console.error('Fatal error:', err); process.exit(1); });