import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getJobs } from '../../services/jobService';
import JobCard from '../../components/jobs/JobCard';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';

function CustomerDashboard() {
  const { token, user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCustomerJobs() {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const res = await getJobs({ mine: 'true' }, token);
        const list = Array.isArray(res)
          ? res
          : (res && (res.jobs || res.jobRequests || res.data)) || [];
        if (active) setJobs(list);
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load your jobs.');
          setJobs([]);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadCustomerJobs();
    return () => {
      active = false;
    };
  }, [token]);

  const openOrQuotedCount = jobs.filter(
    (j) => j.status === 'Open' || j.status === 'Quoted'
  ).length;
  const acceptedCount = jobs.filter((j) => j.status === 'Accepted').length;
  const completedCount = jobs.filter((j) => j.status === 'Completed').length;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Customer Dashboard{user && user.name ? `, ${user.name}` : ''}
          </h1>
          <p className="page-subtitle">
            Post repair jobs, review technician quotes, and track completed work.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/customer/jobs/new" className="btn btn-primary">
            Create Job Request
          </Link>
          <Link to="/technicians" className="btn btn-outline">
            Browse Technicians
          </Link>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: '24px' }}>
        <div className="card stat-card">
          <span className="stat-label">Total Jobs</span>
          <strong className="stat-value">{jobs.length}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Open / Quoted</span>
          <strong className="stat-value">{openOrQuotedCount}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Accepted / In Progress</span>
          <strong className="stat-value">{acceptedCount}</strong>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Completed</span>
          <strong className="stat-value">{completedCount}</strong>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />

      <div className="section-header">
        <h2 className="section-title">Recent Job Requests</h2>
        <Link to="/customer/jobs">View all jobs</Link>
      </div>

      {isLoading ? (
        <LoadingState message="Loading your job requests..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          title="No job requests yet"
          description="Create your first repair request to start receiving technician quotes."
          action={
            <Link to="/customer/jobs/new" className="btn btn-primary">
              Post a Job Request
            </Link>
          }
        />
      ) : (
        <div className="grid-2">
          {jobs.slice(0, 4).map((job) => (
            <JobCard key={job._id || job.id} job={job} />
          ))}
        </div>
      )}
    </section>
  );
}

export default CustomerDashboard;