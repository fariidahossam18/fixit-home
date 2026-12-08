import React, { useState } from 'react';
import { SCHEMA_LIMITS } from '../../constants/enums';
import { validateReviewForm } from '../../utils/validators';
import AlertBanner from '../common/AlertBanner';

function ReviewModal({ job, onClose, onSubmit, isSubmitting = false, errorMessage = '' }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (!job) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validateReviewForm({ rating, comment });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    onSubmit({
      rating: Number(rating),
      comment: comment.trim(),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Submit Job Review">
      <div className="card modal-card">
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>Rate Completed Job</h2>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="page-subtitle" style={{ marginBottom: '16px' }}>
          Job: <strong>{job.title}</strong>
        </p>

        <AlertBanner type="error" message={errorMessage} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="review-rating" className="form-label">
              Rating (1 to 5)
            </label>
            <select
              id="review-rating"
              className="form-control"
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
            >
              <option value={5}>5 — Excellent</option>
              <option value={4}>4 — Good</option>
              <option value={3}>3 — Average</option>
              <option value={2}>2 — Below Average</option>
              <option value={1}>1 — Poor</option>
            </select>
            {fieldErrors.rating && (
              <span className="form-error">{fieldErrors.rating}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="review-comment" className="form-label">
              Comment (Optional, max {SCHEMA_LIMITS.reviewCommentMax} chars)
            </label>
            <textarea
              id="review-comment"
              rows="3"
              className="form-control"
              placeholder="Share feedback on timeliness, quality, and professionalism..."
              maxLength={SCHEMA_LIMITS.reviewCommentMax}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            {fieldErrors.comment && (
              <span className="form-error">{fieldErrors.comment}</span>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReviewModal;