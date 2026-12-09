// Fixed lists used by the schemas (enum validation) and by the frontend dropdowns
const CATEGORIES = ['Plumbing', 'Electrical', 'AC Repair', 'Carpentry', 'Painting', 'Appliance Repair'];

const AREAS = [
  'Nasr City', 'Heliopolis', 'Maadi', 'New Cairo', 'Zamalek',
  'Dokki', 'Mohandessin', '6th of October', 'Sheikh Zayed', 'Downtown',
];

const TIME_WINDOWS = ['Morning', 'Afternoon', 'Evening'];

const JOB_STATUSES = ['Open', 'Quoted', 'Accepted', 'Completed', 'Cancelled'];

const QUOTE_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Withdrawn'];

module.exports = { CATEGORIES, AREAS, TIME_WINDOWS, JOB_STATUSES, QUOTE_STATUSES };
