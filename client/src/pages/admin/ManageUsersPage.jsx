import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAllUsers, deleteUserAccount } from '../../services/authService';
import {
  getTechnicians,
  updateTechnicianAdminStatus,
} from '../../services/technicianService';
import { formatEgp, formatRating } from '../../utils/formatters';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';

function ManageUsersPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadAccounts = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [usersRes, techsRes] = await Promise.all([
        getAllUsers(token).catch(() => []),
        getTechnicians({ includeInactive: 'true' }, token).catch(() => []),
      ]);

      const usersList = Array.isArray(usersRes)
        ? usersRes
        : (usersRes && (usersRes.users || usersRes.data)) || [];
      const techsList = Array.isArray(techsRes)
        ? techsRes
        : (techsRes && (techsRes.technicians || techsRes.data)) || [];

      setUsers(usersList);
      setTechnicians(techsList);
    } catch (err) {
      setErrorMessage(err.message || 'Could not load users and technicians.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [token]);

  const handleToggleTechnicianFlag = async (tech, field) => {
    const techId = tech._id || tech.id;
    const nextValue = !Boolean(tech[field]);
    setBusyId(techId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await updateTechnicianAdminStatus(token, techId, { [field]: nextValue });
      setTechnicians((prev) =>
        prev.map((item) =>
          (item._id || item.id) === techId ? { ...item, [field]: nextValue } : item
        )
      );
      setSuccessMessage('Technician status updated.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not update technician status.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteUser = async (userId) => {
    setBusyId(userId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await deleteUserAccount(token, userId);
      setUsers((prev) => prev.filter((u) => (u._id || u.id) !== userId));
      setSuccessMessage('User account removed.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not delete user account.');
    } finally {
      setBusyId('');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (q) {
        const nameMatch = (u.name || '').toLowerCase().includes(q);
        const emailMatch = (u.email || '').toLowerCase().includes(q);
        if (!nameMatch && !emailMatch) return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Users & Technicians</h1>
          <p className="page-subtitle">
            Verify or deactivate technicians and review registered accounts.
          </p>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />
      <AlertBanner type="success" message={successMessage} />

      <div className="section-block" style={{ marginTop: 0 }}>
        <h2 className="section-title" style={{ marginBottom: '14px' }}>
          Technician Profiles
        </h2>
        {isLoading ? (
          <LoadingState message="Loading technicians..." />
        ) : technicians.length === 0 ? (
          <EmptyState
            title="No technician profiles loaded"
            description="Technician profiles will appear here once returned by your backend API."
          />
        ) : (
          <div className="grid-2">
            {technicians.map((tech) => {
              const techId = tech._id || tech.id;
              const isBusy = busyId === techId;
              const isActiveFlag = tech.isActive !== false;
              return (
                <article key={techId} className="card job-card">
                  <div className="job-card-top">
                    <div>
                      <h3 className="job-title">{tech.name || 'Technician'}</h3>
                      <p className="tech-category">{tech.category}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span
                        className={`badge ${
                          tech.isVerified ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {tech.isVerified ? 'Verified' : 'Unverified'}
                      </span>
                      <span
                        className={`badge ${
                          isActiveFlag ? 'badge-info' : 'badge-neutral'
                        }`}
                      >
                        {isActiveFlag ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="job-meta-grid">
                    <div>
                      <span className="meta-label">Visit Fee:</span>{' '}
                      <strong>{formatEgp(tech.visitFee || 0)}</strong>
                    </div>
                    <div>
                      <span className="meta-label">Rating:</span>{' '}
                      <strong>
                        {formatRating(tech.ratingAverage || 0, tech.ratingCount || 0)}
                      </strong>
                    </div>
                  </div>

                  <div className="job-card-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={isBusy}
                      onClick={() => handleToggleTechnicianFlag(tech, 'isVerified')}
                    >
                      {tech.isVerified ? 'Revoke Verification' : 'Verify Technician'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={isBusy}
                      onClick={() => handleToggleTechnicianFlag(tech, 'isActive')}
                    >
                      {isActiveFlag ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="section-block">
        <h2 className="section-title" style={{ marginBottom: '14px' }}>
          Registered Users
        </h2>

        <div className="card filter-bar">
          <div className="grid-2" style={{ marginBottom: 0 }}>
            <div className="form-group filter-group">
              <label htmlFor="admin-user-search" className="form-label">
                Search Name or Email
              </label>
              <input
                id="admin-user-search"
                type="text"
                className="form-control"
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="form-group filter-group">
              <label htmlFor="admin-role-filter" className="form-label">
                Role Filter
              </label>
              <select
                id="admin-role-filter"
                className="form-control"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="customer">Customer</option>
                <option value="technician">Technician</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
        </div>

        {isLoading ? (
          <LoadingState message="Loading users..." />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            title="No users found"
            description="User accounts will appear here once connected to your backend."
          />
        ) : (
          <div className="grid-2">
            {filteredUsers.map((u) => {
              const uId = u._id || u.id;
              return (
                <article key={uId} className="card job-card">
                  <div className="job-card-top">
                    <div>
                      <h3 className="job-title">{u.name}</h3>
                      <p className="tech-rating">{u.email}</p>
                    </div>
                    <span className="badge badge-info">{u.role}</span>
                  </div>
                  {u.phone && (
                    <div className="page-subtitle">
                      Phone: <strong>{u.phone}</strong>
                    </div>
                  )}
                  <div className="job-card-actions">
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busyId === uId}
                      onClick={() => handleDeleteUser(uId)}
                    >
                      {busyId === uId ? 'Removing...' : 'Delete Account'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default ManageUsersPage;