import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { SERVICE_CATEGORIES, COMMON_AREAS } from '../../constants/enums';
import { getMyTechnicianProfile } from '../../services/technicianService';
import { getJobs } from '../../services/jobService';
import { createQuote } from '../../services/quoteService';
import QuoteFormModal from '../../components/quotes/QuoteFormModal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';

function AvailableJobsPage() {
  const { token } = useAuth();
  const [techProfile, setTechProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [selectedJob, setSelectedJob] = useState(null);
  const [isSubmittingQuote, setIsSubmittingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadJobsAndProfile() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const [profileRes, jobsRes] = await Promise.all([
          getMyTechnicianProfile(token).catch(() => null),
          getJobs({ status: 'Open' }, token),
        ]);

        const profileData =
          profileRes && profileRes.technician ? profileRes.technician : profileRes;
        const jobList = Array.isArray(jobsRes)
          ? jobsRes
          : (jobsRes && (jobsRes.jobs || jobsRes.jobRequests || jobsRes.data)) || [];

        if (active) {
          setTechProfile(profileData || null);
          setJobs(jobList);
          if (profileData && profileData.category) {
            setCategoryFilter(profileData.category);
          }
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load available job requests.');
          setJobs([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadJobsAndProfile();
    return () => {
      active = false;
    };
  }, [token]);

  const matchingJobs = useMemo(() => {
    const techAreas =
      techProfile && Array.isArray(techProfile.serviceAreas)
        ? techProfile.serviceAreas.map((a) => String(a).toLowerCase())
        : [];

    return jobs.filter((job) => {
      // Open and Quoted jobs both still accept quotes
      if (job.status !== 'Open' && job.status !== 'Quoted') return false;
      if (job.alreadyQuoted) return false;

      if (categoryFilter) {
        if (job.category !== categoryFilter) return false;
      } else if (techProfile && techProfile.category) {
        if (job.category !== techProfile.category) return false;
      }

      if (areaFilter) {
        if (String(job.area || '').toLowerCase() !== areaFilter.toLowerCase()) {
          return false;
        }
      } else if (techAreas.length > 0 && job.area) {
        if (!techAreas.includes(String(job.area).toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [jobs, techProfile, categoryFilter, areaFilter]);

  const handleQuoteSubmit = async (quotePayload) => {
    setIsSubmittingQuote(true);
    setQuoteError('');
    setSuccessMessage('');

    try {
      await createQuote(token, quotePayload);
      setSelectedJob(null);
      setSuccessMessage('Quote submitted successfully! View it under My Quotes.');
    } catch (err) {
      setQuoteError(err.message || 'Could not submit quote.');
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Available Job Requests</h1>
          <p className="page-subtitle">
            Open repair requests matching your specialty category and service areas.
          </p>
        </div>
      </div>

      {techProfile && !techProfile.isVerified && (
        <AlertBanner
          type="info"
          message="Note: Your profile is currently unverified. The backend requires verified and active technician status to accept new quotes."
        />
      )}

      <AlertBanner type="error" message={errorMessage} />
      <AlertBanner type="success" message={successMessage} />

      <div className="card filter-bar">
        <div className="grid-2" style={{ marginBottom: 0 }}>
          <div className="form-group filter-group">
            <label htmlFor="avail-cat" className="form-label">
              Category Filter
            </label>
            <select
              id="avail-cat"
              className="form-control"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group filter-group">
            <label htmlFor="avail-area" className="form-label">
              Area Filter
            </label>
            <select
              id="avail-area"
              className="form-control"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              <option value="">All Areas</option>
              {COMMON_AREAS.map((areaItem) => (
                <option key={areaItem} value={areaItem}>
                  {areaItem}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading available open jobs..." />
      ) : matchingJobs.length === 0 ? (
        <EmptyState
          title="No matching open jobs right now"
          description="Check back later or adjust your category/area filters."
        />
      ) : (
        <div className="grid-2">
          {matchingJobs.map((job) => {
            const jobId = job._id || job.id;
            return (
              <article key={jobId} className="card job-card">
                <div className="job-card-top">
                  <div>
                    <span className="tech-category">{job.category}</span>
                    <h3 className="job-title">{job.title}</h3>
                  </div>
                  <StatusBadge status={job.status} />
                </div>

                {job.description && <p className="job-desc">{job.description}</p>}

                <div className="job-meta-grid">
                  <div>
                    <span className="meta-label">Area:</span> <strong>{job.area}</strong>
                  </div>
                  <div>
                    <span className="meta-label">Preferred Date:</span>{' '}
                    <strong>{formatDate(job.preferredDate)}</strong>
                  </div>
                  <div>
                    <span className="meta-label">Time Window:</span>{' '}
                    <strong>{job.timeWindow}</strong>
                  </div>
                  {job.address && (
                    <div>
                      <span className="meta-label">Address:</span> <span>{job.address}</span>
                    </div>
                  )}
                </div>

                {Array.isArray(job.photos) && job.photos.length > 0 && (
                  <div className="job-photos-row">
                    {job.photos.map((photoUrl, index) => (
                      <img
                        key={`${photoUrl}-${index}`}
                        src={photoUrl}
                        alt={`${job.title || 'Job'} photo ${index + 1}`}
                        className="job-photo-thumb"
                      />
                    ))}
                  </div>
                )}

                <div className="job-card-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setQuoteError('');
                      setSelectedJob(job);
                    }}
                  >
                    Submit Quote
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <QuoteFormModal
        isOpen={Boolean(selectedJob)}
        job={selectedJob}
        onClose={() => setSelectedJob(null)}
        onSubmit={handleQuoteSubmit}
        isSubmitting={isSubmittingQuote}
        errorMessage={quoteError}
      />
    </section>
  );
}

export default AvailableJobsPage;