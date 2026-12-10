export const USER_ROLES = ['customer', 'technician', 'admin'];

export const SERVICE_CATEGORIES = [
  'Plumbing',
  'Electrical',
  'AC Repair',
  'Carpentry',
  'Painting',
  'Appliance Repair',
];

export const JOB_STATUSES = [
  'Open',
  'Quoted',
  'Accepted',
  'Completed',
  'Cancelled',
];

export const QUOTE_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Withdrawn',
];

export const TIME_WINDOWS = ['Morning', 'Afternoon', 'Evening'];

export const COMMON_AREAS = [
  'Nasr City',
  'Maadi',
  'New Cairo',
  'Heliopolis',
  'Zamalek',
  'Dokki',
  'Mohandessin',
  '6th of October',
  'Sheikh Zayed',
  'Downtown',
];

export const SCHEMA_LIMITS = {
  userNameMin: 2,
  userNameMax: 60,
  passwordMin: 8,
  phoneMinDigits: 10,
  phoneMaxDigits: 15,
  addressStreetMax: 150,
  technicianBioMax: 500,
  technicianExpMin: 0,
  technicianExpMax: 60,
  visitFeeMin: 0,
  ratingMin: 1,
  ratingMax: 5,
  ratingAvgMin: 0,
  ratingAvgMax: 5,
  jobTitleMax: 100,
  jobDescriptionMax: 1000,
  jobPhotosMax: 5,
  reviewCommentMax: 500,
  quotePriceMin: 0,
  quoteHoursMin: 0.5,
  quoteHoursMax: 72,
  quoteMessageMax: 500,
};