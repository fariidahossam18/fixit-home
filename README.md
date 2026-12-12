# FixIt Home – Home Services Booking Platform

FixIt Home is a MERN web application that connects customers with verified home-service technicians
(plumbing, electrical, AC repair, carpentry, painting and appliance repair).
Customers post a job, receive price quotes from technicians who work in their area, compare them and accept one.
After the job is done, the customer rates the technician.

**Problem it solves:** finding a trustworthy technician usually depends on word of mouth, with no clear prices
and no way to compare offers. FixIt Home gives verified technicians, transparent quotes and real reviews in one place.

## Team

| Name | ID | Role |
|------|----|------|
| Farida Hossam | 58-1136 | Backend and Database |
| Nour Haytham | 61-4359 | Frontend |
| Fayrouz Muhammad | 61-6697 | Authentication & Authorization, Integration |

## Features

**Customer:** register / log in / log out · browse technicians with search, filters (category, area, rating, visit fee) and sorting · view technician profiles and reviews · post, edit, cancel and delete jobs · compare quotes (sort by price, rating or date) and accept one – the others are rejected automatically · mark a job completed and leave a 1–5 star review.

**Technician:** create a profile (category, service areas, visit fee) · see open jobs in their category and areas · send, edit, withdraw and delete quotes · see the customer's contact details only after being accepted · mark jobs completed.

**Admin:** dashboard statistics · verify / deactivate technicians (only verified technicians appear and can quote) · delete users · view all jobs · remove inappropriate reviews.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React (functional components + hooks), React Router, `fetch()` |
| Build tools | Webpack + Babel, Webpack Dev Server (proxy to Express) |
| Backend | Node.js, Express.js (REST API) |
| Database | MongoDB with Mongoose |
| Auth | bcrypt (password hashing), jsonwebtoken (JWT), role-based access |

## Project structure

```
fixit-home/
├── server/
│   ├── index.js              # Express app: middleware, routes, error handler, serves the React build
│   ├── models/               # Mongoose schemas: User, Technician, JobRequest, Quote
│   ├── controllers/          # request handling logic
│   ├── routes/               # URL + HTTP method -> controller
│   ├── middleware/           # authenticateToken, authorizeRole, error handler
│   ├── utils/                # helpers, constants, rating calculation
│   └── seed.js               # demo data
├── client/
│   ├── public/index.html     # HTML template
│   ├── src/                  # React: index.jsx, App.jsx, components/, pages/, services/ (API calls), context/, styles/
│   ├── webpack.config.js     # Webpack + dev server proxy (/api -> 3000)
│   ├── babel.config.json
│   └── package.json          # frontend packages
├── package.json / package-lock.json   # backend packages + scripts
└── .env.example
```

## Setup

Requirements: Node.js (LTS) and MongoDB Community Server running on `mongodb://127.0.0.1:27017`.

```bash
npm run install-all         # installs the backend (root) and the frontend (client/) packages
copy .env.example .env      # macOS/Linux: cp .env.example .env  – then set JWT_SECRET
npm run seed                # optional: demo data
npm run server              # terminal 1: Express API on http://localhost:3000
npm run client              # terminal 2: React (Webpack dev server) on http://localhost:3001, proxies /api to 3000
npm test                    # optional: automatic API tests
```

Production: `npm run build` (creates `client/dist`) then `npm start` – Express serves the API and the built React app on http://localhost:3000.

`.env` variables: `PORT` (3000), `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` (e.g. 1d).

### Demo accounts (after `npm run seed`) – password `Password123`

| Role | Email |
|------|-------|
| Admin | admin@fixit.com |
| Customers | mona@test.com, karim@test.com, salma@test.com |
| Technicians | ahmed@test.com, omar@test.com, youssef@test.com, mahmoud@test.com, hany@test.com |
| Technician (not verified) | tarek@test.com |

## API

Protected routes need the header `Authorization: Bearer <token>`.
No/invalid token → **401**, wrong role → **403**, not found → **404**, invalid data → **400**, duplicate → **409**.
Errors are returned as `{ "message": "..." }`.

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/auth/register | Public | Register (customer or technician) |
| POST | /api/auth/login | Public | Log in, returns a JWT |
| POST | /api/auth/logout | Logged in | Log out |
| GET / PUT | /api/auth/me | Logged in | Get / update own account |
| GET | /api/technicians | Public | Directory: search, filter, sort, pages |
| GET | /api/technicians/:id | Public | Profile + reviews |
| POST | /api/technicians | Technician | Create own profile |
| GET / PUT | /api/technicians/me | Technician | Get / update own profile |
| POST | /api/jobs | Customer | Create a job |
| GET | /api/jobs/mine | Customer | Own jobs (filter by status, sort) |
| GET | /api/jobs/open | Technician | Matching open jobs |
| GET | /api/jobs/:id | Logged in | One job |
| PUT | /api/jobs/:id | Customer | Update an open job |
| DELETE | /api/jobs/:id | Customer / Admin | Delete a job and its quotes |
| PATCH | /api/jobs/:id/cancel | Customer / Admin | Cancel |
| PATCH | /api/jobs/:id/complete | Customer / Technician | Mark completed |
| POST | /api/jobs/:id/review | Customer | Add a review |
| GET | /api/jobs/:id/quotes | Customer / Admin | Quotes on a job |
| POST | /api/quotes | Technician | Send a quote |
| GET | /api/quotes/mine | Technician | Own quotes |
| PUT | /api/quotes/:id | Technician | Edit a pending quote |
| DELETE | /api/quotes/:id | Technician | Delete a quote |
| PATCH | /api/quotes/:id/withdraw | Technician | Withdraw a quote |
| PATCH | /api/quotes/:id/accept | Customer | Accept a quote |
| PATCH | /api/quotes/:id/reject | Customer | Reject a quote |
| GET | /api/admin/stats | Admin | Dashboard numbers |
| GET / DELETE | /api/admin/users(/:id) | Admin | List / delete users |
| GET | /api/admin/technicians | Admin | All technicians |
| PATCH | /api/admin/technicians/:id/verify | Admin | Verify / unverify |
| PATCH | /api/admin/technicians/:id/active | Admin | Activate / deactivate |
| GET | /api/admin/jobs | Admin | All jobs |
| DELETE | /api/admin/jobs/:id/review | Admin | Remove a review |

## Database

Four collections: **users**, **technicians**, **jobrequests**, **quotes** – see the *MongoDB Database Design* document.
