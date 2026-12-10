import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyTechnicianProfile } from '../../services/technicianService';
import { getJobs } from '../../services/jobService';
import { getQuotes } from '../../services/quoteService';
import { formatRating, formatEgp } from '../../utils/formatters';
import LoadingState from '../../components/common/LoadingState';
import AlertBanner from '../../components/common/AlertBanner';

function TechnicianDashboard() {
  const { token, user } = useAuth();
  const [techProfile, setTechProfile] = useState(null);
  const [openJobsCount, setOpenJobsCount] = useState(0);
  const [quotes, setQuotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const [profileRes, jobsRes, quotesRes] = await Promise.all([
          getMyTechnicianProfile(token).catch(() => null),
          getJobs({ status: 'Open', matching: 'true' }, token).catch(() => []),
          getQuotes({ mine: 'true' }, token).catch(() => []),
        ]);

        const profileData =
          profileRes && profileRes.technician ? profileRes.technician : profileRes;
        const jobList = Array.isArray(jobsRes)
          ? jobsRes
          : (jobsRes && (jobsRes.jobs || jobsRes.jobRequests || jobsRes.data)) || [];
        const quoteList = Array.isArray(quotesRes)
          ? quotesRes
          : (quotesRes && (quotesRes.quotes || quotesRes.data)) || [];

        if (active) {
          setTechProfile(profileData || null);
          setOpenJobsCount(jobList.length);
          setQuotes(quoteList);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load technician dashboard.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [token]);

  if (isLoading) {
    return <LoadingState message="Loading technician dashboard..." />;
  }

  const isVerified = Boolean(techProfile && techProfile.isVerified);
  const isActiveTech = techProfile ? techProfile.isActive !== false : true;
  const pendingQuotesCount = quotes.filter((q) => q.status === 'Pending').length;
  const acceptedQuotesCount = quotes.filter((q) => q.status === 'Accepted').length;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Technician Dashboard
            {(techProfile && techProfile.name) || (user && user.name)
              ? `, ${(techProfile && techProfile.name) || user.name}`
              : ''}
          </h1>
          <p className="page-subtitle">
            Monitor your verification badge, rating, open matching jobs, and quotes.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/technician/jobs" className="btn btn-primary">
            Browse Available Jobs
          </Link>
          <Link to="/technician/profile" className="btn btn-outline">
            Edit Technician Profile
          </Link>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />

      {!techProfile && (
        <AlertBanner
          type="info"
          message="Complete your technician profile (category, service areas, and visit fee) so customers can find you and match open jobs."
        />
      )}

      {techProfile && !isVerified && (
        <AlertBanner
          type="info"
          message="Your technician profile is awaiting admin verification. Only verified and active technicians can send quotes."
        />
      )}

      {techProfile && !isActiveTech && (
        <AlertBanner
          type="error"
          message="Your technician profile is currently inactive and hidden from customer searches."
        />
      )}

      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <div className="card stat-card">
          <span className="stat-label">Verification Status</span>
          <strong className="stat-value" style={{ fontSize: '1.2rem' }}>
            {isVerified ? 'Verified' : 'Pending Verification'}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Rating</span>
          <strong className="stat-value" style={{ fontSize: '1.2rem' }}>
            {formatRating(
              techProfile ? techProfile.ratingAverage : 0,
              techProfile ? techProfile.ratingCount : 0
            )}
          </strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Matching Open Jobs</span>
          <strong className="stat-value">{openJobsCount}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Quotes (Pending / Accepted)</span>
          <strong className="stat-value" style={{ fontSize: '1.2rem' }}>
            {pendingQuotesCount} / {acceptedQuotesCount}
          </strong>
        </div>
      </div>

      {techProfile && (
        <div className="card">
          <h2 className="section-title" style={{ marginBottom: '10px' }}>
            Profile Summary
          </h2>
          <div className="job-meta-grid">
            <div>
              <span className="meta-label">Category:</span>{' '}
              <strong>{techProfile.category || 'Not set'}</strong>
            </div>
            <div>
              <span className="meta-label">Visit Fee:</span>{' '}
              <strong>{formatEgp(techProfile.visitFee || 0)}</strong>
            </div>
            <div>
              <span className="meta-label">Service Areas:</span>{' '}
              <strong>
                {Array.isArray(techProfile.serviceAreas) &&
                techProfile.serviceAreas.length > 0
                  ? techProfile.serviceAreas.join(', ')
                  : 'None added'}
              </strong>
            </div>
            <div>
              <span className="meta-label">Account Status:</span>{' '}
              <strong>{isActiveTech ? 'Active' : 'Inactive'}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default TechnicianDashboard;