import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { JOB_STATUSES } from '../../constants/enums';
import {
  getJobs,
  updateJobStatus,
  deleteJobRequest,
} from '../../services/jobService';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';

function ManageJobsPage() {
  const { token } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAllJobs() {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const res = await getJobs({}, token);
        const list = Array.isArray(res)
          ? res
          : (res && (res.jobs || res.jobRequests || res.data)) || [];
        if (active) setJobs(list);
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load job requests.');
          setJobs([]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadAllJobs();
    return () => {
      active = false;
    };
  }, [token]);

  const handleCancelJob = async (jobId) => {
    setBusyId(jobId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await updateJobStatus(token, jobId, 'Cancelled');
      setJobs((prev) =>
        prev.map((j) =>
          (j._id || j.id) === jobId ? { ...j, status: 'Cancelled' } : j
        )
      );
      setSuccessMessage('Job marked as Cancelled.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not cancel job.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteJob = async (jobId) => {
    setBusyId(jobId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await deleteJobRequest(token, jobId);
      setJobs((prev) => prev.filter((j) => (j._id || j.id) !== jobId));
      setSuccessMessage('Job request deleted.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not delete job.');
    } finally {
      setBusyId('');
    }
  };

  const filteredJobs = useMemo(() => {
    if (!statusFilter) return jobs;
    return jobs.filter((j) => j.status === statusFilter);
  }, [jobs, statusFilter]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Job Requests</h1>
          <p className="page-subtitle">
            Monitor all platform job requests and moderate statuses.
          </p>
        </div>
      </div>

      <div className="card filter-bar">
        <div className="form-group filter-group" style={{ maxWidth: '280px' }}>
          <label htmlFor="admin-job-status" className="form-label">
            Filter by Status
          </label>
          <select
            id="admin-job-status"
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
        <LoadingState message="Loading job requests..." />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          title="No job requests found"
          description="Jobs will appear here once created or connected to your backend."
        />
      ) : (
        <div className="grid-2">
          {filteredJobs.map((job) => {
            const jobId = job._id || job.id;
            const isBusy = busyId === jobId;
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
                </div>

                <div className="job-card-actions">
                  {job.status !== 'Cancelled' && job.status !== 'Completed' && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={isBusy}
                      onClick={() => handleCancelJob(jobId)}
                    >
                      Cancel Job
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={isBusy}
                    onClick={() => handleDeleteJob(jobId)}
                  >
                    {isBusy ? 'Deleting...' : 'Delete Job'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default ManageJobsPage;