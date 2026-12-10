import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatDate } from '../../utils/formatters';

function JobCard({
  job,
  onCancelJob,
  onCompleteJob,
  onOpenReview,
  busyJobId = '',
}) {
  const {
    _id,
    id,
    title,
    category,
    description,
    area,
    address,
    preferredDate,
    timeWindow,
    photos = [],
    status,
    review,
  } = job || {};

  const jobId = _id || id;
  const isBusy = busyJobId === jobId;
  const canEdit = status === 'Open';
  const canCancel = status === 'Open' || status === 'Quoted';
  const canComplete = status === 'Accepted';
  const canReview = status === 'Completed' && (!review || review.rating === undefined);

  return (
    <article className="card job-card">
      <div className="job-card-top">
        <div>
          <span className="tech-category">{category}</span>
          <h3 className="job-title">{title}</h3>
        </div>
        <StatusBadge status={status} />
      </div>

      {description && <p className="job-desc">{description}</p>}

      <div className="job-meta-grid">
        <div>
          <span className="meta-label">Area:</span> <strong>{area}</strong>
        </div>
        <div>
          <span className="meta-label">Preferred Date:</span>{' '}
          <strong>{formatDate(preferredDate)}</strong>
        </div>
        <div>
          <span className="meta-label">Time Window:</span>{' '}
          <strong>{timeWindow}</strong>
        </div>
        {address && (
          <div>
            <span className="meta-label">Address:</span> <span>{address}</span>
          </div>
        )}
      </div>

      {Array.isArray(photos) && photos.length > 0 && (
        <div className="job-photos-row">
          {photos.map((photoUrl, index) => (
            <img
              key={`${photoUrl}-${index}`}
              src={photoUrl}
              alt={`${title || 'Job'} reference ${index + 1}`}
              className="job-photo-thumb"
            />
          ))}
        </div>
      )}

      {review && review.rating !== undefined && (
        <div className="review-box">
          <strong>
            Your Review: {review.rating} / 5
          </strong>
          {review.comment && <p style={{ margin: '4px 0 0' }}>{review.comment}</p>}
        </div>
      )}

      <div className="job-card-actions">
        <Link to={`/customer/jobs/${jobId}/quotes`} className="btn btn-outline">
          View Quotes
        </Link>

        {canEdit && (
          <Link to={`/customer/jobs/${jobId}/edit`} className="btn btn-outline">
            Edit Job
          </Link>
        )}

        {canComplete && onCompleteJob && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={isBusy}
            onClick={() => onCompleteJob(jobId)}
          >
            {isBusy ? 'Updating...' : 'Mark Completed'}
          </button>
        )}

        {canReview && onOpenReview && (
          <button
            type="button"
            className="btn btn-accent"
            disabled={isBusy}
            onClick={() => onOpenReview(job)}
          >
            Submit Review
          </button>
        )}

        {canCancel && onCancelJob && (
          <button
            type="button"
            className="btn btn-danger"
            disabled={isBusy}
            onClick={() => onCancelJob(jobId)}
          >
            {isBusy ? 'Cancelling...' : 'Cancel Job'}
          </button>
        )}
      </div>
    </article>
  );
}

export default JobCard;