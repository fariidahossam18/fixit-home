export function formatEgp(amount) {
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return '0 EGP';
  return `${numeric.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })} EGP`;
}

export function formatDate(dateValue) {
  if (!dateValue) return 'Not specified';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'Invalid date';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRating(ratingAverage, ratingCount = 0) {
  const avg = Number(ratingAverage || 0).toFixed(1);
  return `${avg} (${ratingCount} ${ratingCount === 1 ? 'review' : 'reviews'})`;
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Open':
    case 'Pending':
      return 'badge badge-info';
    case 'Quoted':
      return 'badge badge-warning';
    case 'Accepted':
    case 'Completed':
      return 'badge badge-success';
    case 'Rejected':
    case 'Cancelled':
    case 'Withdrawn':
      return 'badge badge-neutral';
    default:
      return 'badge badge-neutral';
  }
}