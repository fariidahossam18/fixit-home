import React from 'react';
import { Link } from 'react-router-dom';
import { formatEgp, formatRating } from '../../utils/formatters';

function TechnicianCard({ technician }) {
  const {
    _id,
    id,
    name,
    category,
    bio,
    yearsOfExperience,
    photoUrl,
    serviceAreas = [],
    visitFee = 0,
    isVerified = false,
    ratingAverage = 0,
    ratingCount = 0,
  } = technician || {};

  const techId = _id || id;
  const initials = (name || 'T')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <article className="card tech-card">
      <div className="tech-card-header">
        {photoUrl ? (
          <img src={photoUrl} alt={name} className="tech-avatar" />
        ) : (
          <div className="tech-avatar-fallback" aria-hidden="true">
            {initials}
          </div>
        )}

        <div className="tech-card-title-group">
          <div className="tech-name-row">
            <h3 className="tech-name">{name || 'Technician'}</h3>
            {isVerified && (
              <span className="badge badge-success">Verified</span>
            )}
          </div>
          <p className="tech-category">{category}</p>
          <p className="tech-rating">{formatRating(ratingAverage, ratingCount)}</p>
        </div>
      </div>

      {bio && (
        <p className="tech-bio">
          {bio.length > 130 ? `${bio.slice(0, 130)}...` : bio}
        </p>
      )}

      <div className="tech-meta-list">
        <div>
          <span className="meta-label">Visit Fee:</span>{' '}
          <strong>{formatEgp(visitFee)}</strong>
        </div>
        {yearsOfExperience !== undefined && yearsOfExperience !== null && (
          <div>
            <span className="meta-label">Experience:</span>{' '}
            <strong>{yearsOfExperience} {yearsOfExperience === 1 ? 'yr' : 'yrs'}</strong>
          </div>
        )}
        <div>
          <span className="meta-label">Areas:</span>{' '}
          <span>
            {Array.isArray(serviceAreas) && serviceAreas.length > 0
              ? serviceAreas.join(', ')
              : 'Not listed'}
          </span>
        </div>
      </div>

      <div className="tech-card-actions">
        <Link to={`/technicians/${techId}`} className="btn btn-outline">
          View Profile
        </Link>
        <Link
          to={`/customer/jobs/new?category=${encodeURIComponent(category || '')}&technicianId=${encodeURIComponent(techId || '')}`}
          className="btn btn-primary"
        >
          Request Job
        </Link>
      </div>
    </article>
  );
}

export default TechnicianCard;