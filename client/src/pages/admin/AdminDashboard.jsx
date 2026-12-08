import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAllUsers } from '../../services/authService';
import { getTechnicians } from '../../services/technicianService';
import { getJobs } from '../../services/jobService';
import { getQuotes } from '../../services/quoteService';
import LoadingState from '../../components/common/LoadingState';
import AlertBanner from '../../components/common/AlertBanner';

function AdminDashboard() {
  const { token } = useAuth();
  const [counts, setCounts] = useState({
    users: 0,
    technicians: 0,
    pendingVerification: 0,
    jobs: 0,
    quotes: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadAdminStats() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const [usersRes, techsRes, jobsRes, quotesRes] = await Promise.all([
          getAllUsers(token).catch(() => []),
          getTechnicians({ includeInactive: 'true' }, token).catch(() => []),
          getJobs({}, token).catch(() => []),
          getQuotes({}, token).catch(() => []),
        ]);

        const usersList = Array.isArray(usersRes)
          ? usersRes
          : (usersRes && (usersRes.users || usersRes.data)) || [];
        const techsList = Array.isArray(techsRes)
          ? techsRes
          : (techsRes && (techsRes.technicians || techsRes.data)) || [];
        const jobsList = Array.isArray(jobsRes)
          ? jobsRes
          : (jobsRes && (jobsRes.jobs || jobsRes.jobRequests || jobsRes.data)) || [];
        const quotesList = Array.isArray(quotesRes)
          ? quotesRes
          : (quotesRes && (quotesRes.quotes || quotesRes.data)) || [];

        const pendingVerify = techsList.filter((t) => !t.isVerified).length;

        if (active) {
          setCounts({
            users: usersList.length,
            technicians: techsList.length,
            pendingVerification: pendingVerify,
            jobs: jobsList.length,
            quotes: quotesList.length,
          });
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err.message || 'Could not load admin summary.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadAdminStats();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Platform overview for users, technician verification, job requests, and quotes.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/admin/users" className="btn btn-primary">
            Manage Users & Technicians
          </Link>
          <Link to="/admin/jobs" className="btn btn-outline">
            Manage Job Requests
          </Link>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />

      {isLoading ? (
        <LoadingState message="Loading platform metrics..." />
      ) : (
        <div className="grid-4">
          <div className="card stat-card">
            <span className="stat-label">Registered Users</span>
            <strong className="stat-value">{counts.users}</strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Technicians (Unverified)</span>
            <strong className="stat-value" style={{ fontSize: '1.35rem' }}>
              {counts.technicians} ({counts.pendingVerification})
            </strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Job Requests</span>
            <strong className="stat-value">{counts.jobs}</strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Submitted Quotes</span>
            <strong className="stat-value">{counts.quotes}</strong>
          </div>
        </div>
      )}
    </section>
  );
}

export default AdminDashboard;