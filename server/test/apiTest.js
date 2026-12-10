// End-to-end API test: starts the server, runs real requests against MongoDB, prints PASS / FAIL.
// Run with:  npm run seed   then   npm test
// (It adds test data, so run "npm run seed" again before a demo.)
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const { spawn } = require('child_process');
const path = require('path');

const PORT = 3055;
const BASE = `http://localhost:${PORT}/api`;
let passed = 0;
let failed = 0;

function check(name, condition, extra = '') {
  if (condition) passed++;
  else failed++;
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${!condition && extra ? '  -> ' + extra : ''}`);
}

async function call(method, url, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function login(email) {
  const r = await call('POST', '/auth/login', { body: { email, password: 'Password123' } });
  return r.data.token;
}

async function run() {
  // ---------- Auth ----------
  let r = await call('GET', '/health');
  check('server is running', r.status === 200);

  r = await call('POST', '/auth/register', { body: { name: 'Test', email: 'weak@test.com', password: 'abc', phone: '01012345678' } });
  check('register with weak password -> 400', r.status === 400, r.status);

  const email = `new${Date.now()}@test.com`;
  r = await call('POST', '/auth/register', { body: { name: 'New Customer', email, password: 'Test1234', phone: '01012345678' } });
  check('register new customer -> 201 + token', r.status === 201 && !!r.data.token, JSON.stringify(r.data));
  check('password hash is never returned', r.data.user && r.data.user.passwordHash === undefined);

  r = await call('POST', '/auth/register', { body: { name: 'New Customer', email, password: 'Test1234', phone: '01012345678' } });
  check('register same email -> 409', r.status === 409, r.status);

  r = await call('POST', '/auth/register', { body: { name: 'Hacker', email: `x${Date.now()}@t.com`, password: 'Test1234', phone: '01012345678', role: 'admin' } });
  check('cannot register as admin -> 400', r.status === 400, r.status);

  r = await call('POST', '/auth/login', { body: { email: 'mona@test.com', password: 'wrong' } });
  check('wrong password -> 401', r.status === 401, r.status);

  const mona = await login('mona@test.com');
  const ahmed = await login('ahmed@test.com');
  const omar = await login('omar@test.com');
  const tarek = await login('tarek@test.com');
  const admin = await login('admin@fixit.com');
  check('seeded accounts can log in', mona && ahmed && omar && tarek && admin, 'did you run npm run seed?');

  r = await call('GET', '/auth/me', { token: mona });
  check('GET /auth/me returns the user', r.data.email === 'mona@test.com');

  // ---------- Protection ----------
  r = await call('GET', '/jobs/mine');
  check('no token -> 401', r.status === 401, r.status);
  r = await call('GET', '/jobs/mine', { token: 'abc.def.ghi' });
  check('invalid token -> 401', r.status === 401, r.status);
  r = await call('GET', '/jobs/open', { token: mona });
  check('customer on technician route -> 403', r.status === 403, r.status);
  r = await call('GET', '/admin/stats', { token: ahmed });
  check('technician on admin route -> 403', r.status === 403, r.status);
  r = await call('GET', '/jobs/abc', { token: mona });
  check('invalid id -> 400', r.status === 400, r.status);
  r = await call('GET', '/nothing-here');
  check('unknown route -> 404', r.status === 404, r.status);

  // ---------- Search / filter / sort ----------
  r = await call('GET', '/technicians?category=Plumbing&area=Maadi&sort=feeAsc');
  const names = (r.data.technicians || []).map((t) => t.name);
  check('filter Plumbing in Maadi sorted by fee', names[0] === 'Ahmed Samir' && names[1] === 'Omar Hassan', names.join(', '));
  r = await call('GET', '/technicians?search=heater');
  check('text search "heater" finds Ahmed', (r.data.technicians || []).some((t) => t.name === 'Ahmed Samir'));
  r = await call('GET', '/technicians');
  check('unverified technician (Tarek) is hidden', !(r.data.technicians || []).some((t) => t.name === 'Tarek Said'));
  r = await call('GET', '/technicians?minRating=abc');
  check('bad number in filter -> 400', r.status === 400, r.status);

  // ---------- Job CRUD ----------
  r = await call('POST', '/jobs', { token: mona, body: { category: 'Plumbing', title: 'Old date', description: 'Testing past date', area: 'Maadi', preferredDate: '2020-01-01', timeWindow: 'Morning' } });
  check('job with past date -> 400', r.status === 400, r.status);
  r = await call('POST', '/jobs', { token: mona, body: { category: 'Cooking', title: 'Bad', description: 'Bad category test', area: 'Maadi', preferredDate: inDays(2), timeWindow: 'Morning' } });
  check('job with invalid category -> 400', r.status === 400, r.status);

  r = await call('POST', '/jobs', { token: mona, body: { category: 'Plumbing', title: 'Bathroom tap dripping', description: 'The tap drips all night', area: 'Maadi', address: '12 Road 9', preferredDate: inDays(2), timeWindow: 'Evening' } });
  check('CREATE job -> 201', r.status === 201, JSON.stringify(r.data));
  const jobId = r.data._id;

  r = await call('PUT', `/jobs/${jobId}`, { token: mona, body: { title: 'Bathroom tap dripping badly' } });
  check('UPDATE job -> 200', r.status === 200 && r.data.title === 'Bathroom tap dripping badly', r.status);
  r = await call('PUT', `/jobs/${jobId}`, { token: await login('karim@test.com'), body: { title: 'hack' } });
  check('another customer cannot edit -> 403', r.status === 403, r.status);

  r = await call('GET', '/jobs/mine?status=Open', { token: mona });
  check('READ my jobs filtered by status', Array.isArray(r.data) && r.data.some((j) => j._id === jobId));

  // ---------- Quotes ----------
  r = await call('GET', '/jobs/open', { token: ahmed });
  check('technician sees the new job in open jobs', (r.data.jobs || []).some((j) => j._id === jobId));
  r = await call('GET', `/jobs/${jobId}`, { token: ahmed });
  check('non-accepted technician cannot see customer phone', r.status === 200 && r.data.customer && r.data.customer.phone === undefined);

  r = await call('POST', '/quotes', { token: ahmed, body: { jobRequest: jobId, price: 300, estimatedHours: 1, visitDate: inDays(2), message: 'I can fix it' } });
  check('CREATE quote (Ahmed) -> 201', r.status === 201, JSON.stringify(r.data));
  const ahmedQuote = r.data._id;
  r = await call('POST', '/quotes', { token: ahmed, body: { jobRequest: jobId, price: 250, visitDate: inDays(2) } });
  check('second quote on same job -> 409', r.status === 409, r.status);
  r = await call('POST', '/quotes', { token: omar, body: { jobRequest: jobId, price: 400, visitDate: inDays(3) } });
  check('CREATE quote (Omar) -> 201', r.status === 201, r.status);
  const omarQuote = r.data._id;
  r = await call('POST', '/quotes', { token: tarek, body: { jobRequest: jobId, price: 100, visitDate: inDays(3) } });
  check('unverified technician cannot quote -> 403', r.status === 403, r.status);

  r = await call('PUT', `/quotes/${ahmedQuote}`, { token: ahmed, body: { price: 280 } });
  check('UPDATE own pending quote', r.status === 200 && r.data.price === 280, r.status);

  r = await call('GET', `/jobs/${jobId}`, { token: mona });
  check('job status became Quoted', r.data.status === 'Quoted', r.data.status);
  r = await call('GET', `/jobs/${jobId}/quotes?sort=price`, { token: mona });
  check('customer sees 2 quotes sorted by price', r.data.length === 2 && r.data[0].price <= r.data[1].price);

  r = await call('PATCH', `/quotes/${ahmedQuote}/accept`, { token: mona });
  check('ACCEPT quote -> 200', r.status === 200, JSON.stringify(r.data));
  r = await call('GET', `/jobs/${jobId}/quotes`, { token: mona });
  const omarStatus = (r.data.find((q) => q._id === omarQuote) || {}).status;
  check('other quote was rejected automatically', omarStatus === 'Rejected', omarStatus);
  r = await call('GET', `/jobs/${jobId}`, { token: ahmed });
  check('accepted technician now sees customer phone', r.data.customer && !!r.data.customer.phone);
  r = await call('DELETE', `/jobs/${jobId}`, { token: mona });
  check('accepted job cannot be deleted -> 400', r.status === 400, r.status);

  // ---------- Complete + review + rating ----------
  r = await call('GET', '/technicians?category=Plumbing');
  const before = (r.data.technicians.find((t) => t.name === 'Ahmed Samir') || {}).ratingCount;
  r = await call('POST', `/jobs/${jobId}/review`, { token: mona, body: { rating: 5 } });
  check('review before completion -> 400', r.status === 400, r.status);
  r = await call('PATCH', `/jobs/${jobId}/complete`, { token: ahmed });
  check('accepted technician marks job completed', r.status === 200 && r.data.status === 'Completed', r.status);
  r = await call('POST', `/jobs/${jobId}/review`, { token: mona, body: { rating: 6 } });
  check('rating 6 -> 400', r.status === 400, r.status);
  r = await call('POST', `/jobs/${jobId}/review`, { token: mona, body: { rating: 5, comment: 'Great' } });
  check('add review -> 201', r.status === 201, r.status);
  r = await call('GET', '/technicians?category=Plumbing');
  const after = (r.data.technicians.find((t) => t.name === 'Ahmed Samir') || {}).ratingCount;
  check('technician rating recalculated (aggregation)', after === before + 1, `${before} -> ${after}`);

  // ---------- Cancel / withdraw / delete ----------
  r = await call('POST', '/jobs', { token: mona, body: { category: 'Plumbing', title: 'To be deleted', description: 'Delete test job', area: 'Maadi', preferredDate: inDays(4), timeWindow: 'Morning' } });
  const job2 = r.data._id;
  r = await call('POST', '/quotes', { token: omar, body: { jobRequest: job2, price: 200, visitDate: inDays(4) } });
  const q2 = r.data._id;
  r = await call('POST', '/quotes', { token: ahmed, body: { jobRequest: job2, price: 180, visitDate: inDays(4) } });
  r = await call('PATCH', `/quotes/${r.data._id}/reject`, { token: mona });
  check('customer REJECTS one quote', r.status === 200 && r.data.status === 'Rejected', r.status);
  r = await call('PATCH', `/quotes/${q2}/withdraw`, { token: omar });
  check('WITHDRAW quote', r.status === 200 && r.data.status === 'Withdrawn', r.status);
  r = await call('GET', `/jobs/${job2}`, { token: mona });
  check('job goes back to Open after withdraw', r.data.status === 'Open', r.data.status);
  r = await call('DELETE', `/quotes/${q2}`, { token: omar });
  check('DELETE quote', r.status === 200, r.status);
  r = await call('PATCH', `/jobs/${job2}/cancel`, { token: admin });
  check('admin CANCELS a job', r.status === 200 && r.data.status === 'Cancelled', r.status);
  r = await call('DELETE', `/jobs/${job2}`, { token: mona });
  check('DELETE job', r.status === 200, r.status);
  r = await call('GET', `/jobs/${job2}`, { token: mona });
  check('deleted job -> 404', r.status === 404, r.status);

  // ---------- Technician profile ----------
  r = await call('GET', '/technicians/me', { token: ahmed });
  check('technician reads own profile', r.status === 200 && r.data.name === 'Ahmed Samir');
  r = await call('PUT', '/technicians/me', { token: ahmed, body: { bio: 'Leak repair, water heaters and bathrooms.', isVerified: false, ratingAverage: 1 } });
  check('protected fields cannot be changed by the user', r.data.isVerified === true && r.data.ratingAverage > 1);

  // ---------- Admin ----------
  r = await call('GET', '/admin/stats', { token: admin });
  check('admin stats', r.status === 200 && r.data.users.customer >= 3, JSON.stringify(r.data));
  r = await call('GET', '/admin/technicians?verified=false', { token: admin });
  const tarekProfile = (r.data || []).find((t) => t.name === 'Tarek Said');
  check('admin lists unverified technicians', !!tarekProfile);
  r = await call('PATCH', `/admin/technicians/${tarekProfile._id}/verify`, { token: admin, body: { isVerified: true } });
  check('admin verifies Tarek', r.status === 200 && r.data.isVerified === true, r.status);
  r = await call('GET', '/technicians?category=Painting');
  check('Tarek now appears in the directory', (r.data.technicians || []).some((t) => t.name === 'Tarek Said'));
  await call('PATCH', `/admin/technicians/${tarekProfile._id}/verify`, { token: admin, body: { isVerified: false } });
  r = await call('GET', '/admin/users?search=mona', { token: admin });
  check('admin searches users', r.status === 200 && r.data.length >= 1);
  r = await call('GET', '/admin/jobs?status=Completed', { token: admin });
  check('admin filters jobs by status', r.status === 200 && r.data.every((j) => j.status === 'Completed'));

  console.log(`\n${passed} passed, ${failed} failed`);
}

// Start the real server on a test port, run the tests, then stop it
const server = spawn(process.execPath, [path.join(__dirname, '..', 'index.js')], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'ignore', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(d));

(async () => {
  for (let i = 0; i < 40; i++) {
    try {
      await fetch(`${BASE}/health`);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  try {
    await run();
  } catch (err) {
    console.log('TEST CRASHED:', err);
    failed++;
  }
  server.kill();
  process.exit(failed ? 1 : 0);
})();
