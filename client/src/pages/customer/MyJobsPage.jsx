import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { JOB_STATUSES } from '../../constants/enums';
import {
  getJobs,
  updateJobStatus,
  submitJobReview,
} from '../../services/jobService';
import JobCard from '../../components/jobs/JobCard';
import ReviewModal from '../../components/jobs/ReviewModal';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';

function MyJobsPage() {
  const { token } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyJobId, setBusyJobId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [reviewJob, setReviewJob] = useState(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadJobs = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await getJobs({ mine: 'true' }, token);
      const list = Array.isArray(res)
        ? res
        : (res && (res.jobs || res.jobRequests || res.data)) || [];
      setJobs(list);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to load job requests.');
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, [token]);

  const handleCancelJob = async (jobId) => {
    setBusyJobId(jobId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await updateJobStatus(token, jobId, 'Cancelled');
      setJobs((prev) =>
        prev.map((j) =>
          (j._id || j.id) === jobId ? { ...j, status: 'Cancelled' } : j
        )
      );
      setSuccessMessage('Job request marked as Cancelled.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not cancel job request.');
    } finally {
      setBusyJobId('');
    }
  };

  const handleCompleteJob = async (jobId) => {
    setBusyJobId(jobId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await updateJobStatus(token, jobId, 'Completed');
      setJobs((prev) =>
        prev.map((j) =>
          (j._id || j.id) === jobId ? { ...j, status: 'Completed' } : j
        )
      );
      setSuccessMessage('Job marked as Completed. You can now leave a review.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not mark job as completed.');
    } finally {
      setBusyJobId('');
    }
  };

  const handleReviewSubmit = async (reviewPayload) => {
    if (!reviewJob) return;
    const jobId = reviewJob._id || reviewJob.id;
    setIsSubmittingReview(true);
    setReviewError('');
    try {
      await submitJobReview(token, jobId, reviewPayload);
      setJobs((prev) =>
        prev.map((j) =>
          (j._id || j.id) === jobId
            ? { ...j, review: { ...reviewPayload, createdAt: new Date().toISOString() } }
            : j
        )
      );
      setReviewJob(null);
      setSuccessMessage('Thank you! Your review has been submitted.');
    } catch (err) {
      setReviewError(err.message || 'Could not submit review.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const filteredJobs = useMemo(() => {
    if (!statusFilter) return jobs;
    return jobs.filter((job) => job.status === statusFilter);
  }, [jobs, statusFilter]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Job Requests</h1>
          <p className="page-subtitle">
            Manage open jobs, compare quotes, mark accepted work completed, and review technicians.
          </p>
        </div>
        <Link to="/customer/jobs/new" className="btn btn-primary">
          New Job Request
        </Link>
      </div>

      <div className="card filter-bar">
        <div className="form-group filter-group" style={{ maxWidth: '280px' }}>
          <label htmlFor="job-status-filter" className="form-label">
            Filter by Status
          </label>
          <select
            id="job-status-filter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {JOB_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />
      <AlertBanner type="success" message={successMessage} />

      {isLoading ? (
        <LoadingState message="Loading your job requests..." />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          title="No jobs in this view"
          description="Create a new job request or switch the status filter."
          action={
            <Link to="/customer/jobs/new" className="btn btn-primary">
              Create Job Request
            </Link>
          }
        />
      ) : (
        <div className="grid-2">
          {filteredJobs.map((job) => (
            <JobCard
              key={job._id || job.id}
              job={job}
              busyJobId={busyJobId}
              onCancelJob={handleCancelJob}
              onCompleteJob={handleCompleteJob}
              onOpenReview={(selectedJob) => {
                setReviewError('');
                setReviewJob(selectedJob);
              }}
            />
          ))}
        </div>
      )}

      <ReviewModal
        job={reviewJob}
        onClose={() => setReviewJob(null)}
        onSubmit={handleReviewSubmit}
        isSubmitting={isSubmittingReview}
        errorMessage={reviewError}
      />
    </section>
  );
}

export default MyJobsPage;