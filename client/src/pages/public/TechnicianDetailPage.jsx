import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTechnicianById } from '../../services/technicianService';
import { formatEgp, formatRating, formatDate } from '../../utils/formatters';
import LoadingState from '../../components/common/LoadingState';
import AlertBanner from '../../components/common/AlertBanner';
import EmptyState from '../../components/common/EmptyState';

function TechnicianDetailPage() {
  const { id } = useParams();
  const [technician, setTechnician] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const res = await getTechnicianById(id);
        const techData = res && res.technician ? res.technician : res;
        const reviewList =
          (res && Array.isArray(res.reviews) && res.reviews) ||
          (techData && Array.isArray(techData.reviews) && techData.reviews) ||
          [];

        if (active) {
          setTechnician(techData || null);
          setReviews(reviewList);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load technician profile.');
          setTechnician(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  if (isLoading) {
    return <LoadingState message="Loading technician profile..." />;
  }

  if (errorMessage) {
    return (
      <div>
        <AlertBanner type="error" message={errorMessage} />
        <Link to="/technicians" className="btn btn-outline">
          Back to Technicians
        </Link>
      </div>
    );
  }

  if (!technician) {
    return (
      <EmptyState
        title="Technician Not Found"
        description="This technician profile could not be found."
        action={
          <Link to="/technicians" className="btn btn-primary">
            Back to Technicians
          </Link>
        }
      />
    );
  }

  const {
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
  } = technician;

  return (
    <section>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/technicians">Back to Technicians Directory</Link>
      </div>

      <div className="card detail-card">
        <div className="detail-top">
          {photoUrl ? (
            <img src={photoUrl} alt={name} className="detail-avatar" />
          ) : (
            <div className="tech-avatar-fallback detail-avatar" aria-hidden="true">
              {(name || 'T').slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="detail-main-info">
            <div className="tech-name-row">
              <h1 className="page-title">{name}</h1>
              {isVerified ? (
                <span className="badge badge-success">Verified Technician</span>
              ) : (
                <span className="badge badge-neutral">Unverified</span>
              )}
            </div>
            <p className="tech-category">{category}</p>
            <p className="tech-rating">{formatRating(ratingAverage, ratingCount)}</p>

            <div className="detail-stats">
              <div>
                <span className="meta-label">Visit Fee:</span>{' '}
                <strong>{formatEgp(visitFee)}</strong>
              </div>
              {yearsOfExperience !== undefined && yearsOfExperience !== null && (
                <div>
                  <span className="meta-label">Experience:</span>{' '}
                  <strong>
                    {yearsOfExperience} {yearsOfExperience === 1 ? 'year' : 'years'}
                  </strong>
                </div>
              )}
            </div>

            <div style={{ marginTop: '16px' }}>
              <Link
                to={`/customer/jobs/new?category=${encodeURIComponent(category || '')}&technicianId=${encodeURIComponent(id || '')}`}
                className="btn btn-primary"
              >
                Create a Job Request
              </Link>
            </div>
          </div>
        </div>

        <hr className="divider" />

        <div>
          <h3>About</h3>
          <p>{bio || 'No bio provided yet.'}</p>
        </div>

        <div>
          <h3>Service Areas</h3>
          <div className="area-tags">
            {Array.isArray(serviceAreas) && serviceAreas.length > 0 ? (
              serviceAreas.map((areaItem) => (
                <span key={areaItem} className="badge badge-info">
                  {areaItem}
                </span>
              ))
            ) : (
              <span className="page-subtitle">No service areas specified.</span>
            )}
          </div>
        </div>
      </div>

      <div className="section-block">
        <h2 className="section-title">Customer Reviews</h2>
        {reviews.length === 0 ? (
          <div className="card">
            <p className="page-subtitle" style={{ margin: 0 }}>
              No reviews displayed for this technician yet.
            </p>
          </div>
        ) : (
          <div className="grid-2">
            {reviews.map((rev, idx) => (
              <div key={rev._id || idx} className="card">
                <div className="review-header">
                  <strong>Rating: {rev.rating} / 5</strong>
                  {rev.createdAt && (
                    <span className="page-subtitle">{formatDate(rev.createdAt)}</span>
                  )}
                </div>
                <p style={{ margin: '8px 0 0' }}>
                  {rev.comment || 'Completed repair job.'}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default TechnicianDetailPage;