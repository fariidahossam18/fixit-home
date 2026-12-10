import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { formatEgp, formatDate, formatRating } from '../../utils/formatters';

function QuoteCard({
  quote,
  canRespond = false,
  onAccept,
  onReject,
  isBusy = false,
}) {
  const {
    _id,
    id,
    price,
    estimatedHours,
    message,
    visitDate,
    status,
    technician,
  } = quote || {};

  const quoteId = _id || id;
  const techObj =
    technician && typeof technician === 'object' ? technician : null;
  const techId = techObj ? techObj._id || techObj.id : technician;
  const techName = techObj && techObj.name ? techObj.name : 'Technician';

  return (
    <article className="card quote-card">
      <div className="job-card-top">
        <div>
          <h3 className="job-title">{techName}</h3>
          {techObj && (
            <p className="tech-rating">
              {techObj.category ? `${techObj.category} · ` : ''}
              {formatRating(techObj.ratingAverage || 0, techObj.ratingCount || 0)}
              {techObj.isVerified ? ' · Verified' : ''}
            </p>
          )}
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="quote-metrics">
        <div>
          <span className="meta-label">Quoted Price:</span>{' '}
          <strong className="quote-price">{formatEgp(price)}</strong>
        </div>
        {estimatedHours !== undefined && estimatedHours !== null && (
          <div>
            <span className="meta-label">Est. Duration:</span>{' '}
            <strong>{estimatedHours} hrs</strong>
          </div>
        )}
        <div>
          <span className="meta-label">Proposed Visit:</span>{' '}
          <strong>{formatDate(visitDate)}</strong>
        </div>
      </div>

      {message && <p className="job-desc">{message}</p>}

      <div className="job-card-actions">
        {techId && (
          <Link to={`/technicians/${techId}`} className="btn btn-outline">
            View Technician
          </Link>
        )}

        {canRespond && status === 'Pending' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isBusy}
              onClick={() => onAccept(quoteId)}
            >
              {isBusy ? 'Processing...' : 'Accept Quote'}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={isBusy}
              onClick={() => onReject(quoteId)}
            >
              {isBusy ? 'Processing...' : 'Reject'}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default QuoteCard;