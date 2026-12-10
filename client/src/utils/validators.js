import {
  USER_ROLES,
  SERVICE_CATEGORIES,
  TIME_WINDOWS,
  SCHEMA_LIMITS,
} from '../constants/enums';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DIGITS_ONLY_REGEX = /^\d+$/;
const HAS_LETTER_REGEX = /[A-Za-z]/;
const HAS_NUMBER_REGEX = /\d/;

export function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (err) {
    return false;
  }
}

export function isNotPastDate(dateString) {
  if (!dateString) return false;
  const selected = new Date(dateString);
  if (Number.isNaN(selected.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const normalized = new Date(selected);
  normalized.setHours(0, 0, 0, 0);
  return normalized >= today;
}

export function validateRegistrationForm(values) {
  const errors = {};
  const trimmedName = (values.name || '').trim();
  const trimmedEmail = (values.email || '').trim();
  const password = values.password || '';
  const phone = (values.phone || '').trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (
    trimmedName.length < SCHEMA_LIMITS.userNameMin ||
    trimmedName.length > SCHEMA_LIMITS.userNameMax
  ) {
    errors.name = `Name must be between ${SCHEMA_LIMITS.userNameMin} and ${SCHEMA_LIMITS.userNameMax} characters.`;
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (
    password.length < SCHEMA_LIMITS.passwordMin ||
    !HAS_LETTER_REGEX.test(password) ||
    !HAS_NUMBER_REGEX.test(password)
  ) {
    errors.password = `Password must be at least ${SCHEMA_LIMITS.passwordMin} characters and include both letters and numbers.`;
  }

  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!DIGITS_ONLY_REGEX.test(phone)) {
    errors.phone = 'Phone number must contain digits only.';
  } else if (
    phone.length < SCHEMA_LIMITS.phoneMinDigits ||
    phone.length > SCHEMA_LIMITS.phoneMaxDigits
  ) {
    errors.phone = `Phone number must be ${SCHEMA_LIMITS.phoneMinDigits} to ${SCHEMA_LIMITS.phoneMaxDigits} digits.`;
  }

  if (!USER_ROLES.includes(values.role)) {
    errors.role = 'Please select a valid role.';
  }

  const street = (values.addressStreet || '').trim();
  if (street.length > SCHEMA_LIMITS.addressStreetMax) {
    errors.addressStreet = `Street address cannot exceed ${SCHEMA_LIMITS.addressStreetMax} characters.`;
  }

  return errors;
}

export function validateLoginForm(values) {
  const errors = {};
  const trimmedEmail = (values.email || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

export function validateJobRequestForm(values) {
  const errors = {};
  const title = (values.title || '').trim();
  const description = (values.description || '').trim();
  const area = (values.area || '').trim();
  const address = (values.address || '').trim();
  const photos = Array.isArray(values.photos) ? values.photos : [];

  if (!title) {
    errors.title = 'Job title is required.';
  } else if (title.length > SCHEMA_LIMITS.jobTitleMax) {
    errors.title = `Title cannot exceed ${SCHEMA_LIMITS.jobTitleMax} characters.`;
  }

  if (!SERVICE_CATEGORIES.includes(values.category)) {
    errors.category = 'Please choose a valid service category.';
  }

  if (!description) {
    errors.description = 'Problem description is required.';
  } else if (description.length > SCHEMA_LIMITS.jobDescriptionMax) {
    errors.description = `Description cannot exceed ${SCHEMA_LIMITS.jobDescriptionMax} characters.`;
  }

  if (!area) {
    errors.area = 'Service area is required.';
  }

  if (address.length > SCHEMA_LIMITS.addressStreetMax) {
    errors.address = `Address cannot exceed ${SCHEMA_LIMITS.addressStreetMax} characters.`;
  }

  if (!values.preferredDate) {
    errors.preferredDate = 'Preferred date is required.';
  } else if (!isNotPastDate(values.preferredDate)) {
    errors.preferredDate = 'Preferred date cannot be in the past.';
  }

  if (!TIME_WINDOWS.includes(values.timeWindow)) {
    errors.timeWindow = 'Please select Morning, Afternoon, or Evening.';
  }

  if (photos.length > SCHEMA_LIMITS.jobPhotosMax) {
    errors.photos = `You can attach up to ${SCHEMA_LIMITS.jobPhotosMax} photo URLs.`;
  } else if (photos.some((url) => !isValidHttpUrl(url))) {
    errors.photos = 'Every photo entry must be a valid http or https URL.';
  }

  return errors;
}

export function validateQuoteForm(values) {
  const errors = {};
  const price = Number(values.price);
  const hasHours =
    values.estimatedHours !== '' &&
    values.estimatedHours !== null &&
    values.estimatedHours !== undefined;
  const estimatedHours = hasHours ? Number(values.estimatedHours) : null;
  const message = (values.message || '').trim();

  if (values.price === '' || Number.isNaN(price) || price < SCHEMA_LIMITS.quotePriceMin) {
    errors.price = 'Quote price must be 0 EGP or higher.';
  }

  if (hasHours) {
    if (
      Number.isNaN(estimatedHours) ||
      estimatedHours < SCHEMA_LIMITS.quoteHoursMin ||
      estimatedHours > SCHEMA_LIMITS.quoteHoursMax
    ) {
      errors.estimatedHours = `Estimated hours must be between ${SCHEMA_LIMITS.quoteHoursMin} and ${SCHEMA_LIMITS.quoteHoursMax}.`;
    }
  }

  if (!values.visitDate) {
    errors.visitDate = 'Proposed visit date is required.';
  } else if (!isNotPastDate(values.visitDate)) {
    errors.visitDate = 'Proposed visit date cannot be in the past.';
  }

  if (message.length > SCHEMA_LIMITS.quoteMessageMax) {
    errors.message = `Message cannot exceed ${SCHEMA_LIMITS.quoteMessageMax} characters.`;
  }

  return errors;
}

export function validateReviewForm(values) {
  const errors = {};
  const rating = Number(values.rating);
  const comment = (values.comment || '').trim();

  if (
    Number.isNaN(rating) ||
    rating < SCHEMA_LIMITS.ratingMin ||
    rating > SCHEMA_LIMITS.ratingMax
  ) {
    errors.rating = 'Rating must be between 1 and 5.';
  }

  if (comment.length > SCHEMA_LIMITS.reviewCommentMax) {
    errors.comment = `Comment cannot exceed ${SCHEMA_LIMITS.reviewCommentMax} characters.`;
  }

  return errors;
}

export function validateTechnicianProfileForm(values) {
  const errors = {};
  const name = (values.name || '').trim();
  const bio = (values.bio || '').trim();
  const serviceAreas = Array.isArray(values.serviceAreas) ? values.serviceAreas : [];
  const visitFee = Number(values.visitFee);

  if (!name) {
    errors.name = 'Technician name is required.';
  } else if (
    name.length < SCHEMA_LIMITS.userNameMin ||
    name.length > SCHEMA_LIMITS.userNameMax
  ) {
    errors.name = `Name must be between ${SCHEMA_LIMITS.userNameMin} and ${SCHEMA_LIMITS.userNameMax} characters.`;
  }

  if (!SERVICE_CATEGORIES.includes(values.category)) {
    errors.category = 'Please choose a valid category.';
  }

  if (bio.length > SCHEMA_LIMITS.technicianBioMax) {
    errors.bio = `Bio cannot exceed ${SCHEMA_LIMITS.technicianBioMax} characters.`;
  }

  if (
    values.yearsOfExperience !== '' &&
    values.yearsOfExperience !== null &&
    values.yearsOfExperience !== undefined
  ) {
    const exp = Number(values.yearsOfExperience);
    if (
      Number.isNaN(exp) ||
      exp < SCHEMA_LIMITS.technicianExpMin ||
      exp > SCHEMA_LIMITS.technicianExpMax
    ) {
      errors.yearsOfExperience = `Years of experience must be between ${SCHEMA_LIMITS.technicianExpMin} and ${SCHEMA_LIMITS.technicianExpMax}.`;
    }
  }

  if (values.photoUrl && !isValidHttpUrl(values.photoUrl)) {
    errors.photoUrl = 'Photo URL must be a valid http or https URL.';
  }

  if (serviceAreas.length === 0) {
    errors.serviceAreas = 'Select or add at least one service area.';
  }

  if (values.visitFee === '' || Number.isNaN(visitFee) || visitFee < SCHEMA_LIMITS.visitFeeMin) {
    errors.visitFee = 'Visit fee must be 0 EGP or higher.';
  }

  return errors;
}