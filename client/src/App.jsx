import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/routing/ProtectedRoute';
import EmptyState from './components/common/EmptyState';
import LandingPage from './pages/public/LandingPage';
import TechniciansPage from './pages/public/TechniciansPage';
import TechnicianDetailPage from './pages/public/TechnicianDetailPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import MyJobsPage from './pages/customer/MyJobsPage';
import JobFormPage from './pages/customer/JobFormPage';
import JobQuotesPage from './pages/customer/JobQuotesPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';
import TechnicianDashboard from './pages/technician/TechnicianDashboard';
import AvailableJobsPage from './pages/technician/AvailableJobsPage';
import MyQuotesPage from './pages/technician/MyQuotesPage';
import TechnicianProfilePage from './pages/technician/TechnicianProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsersPage from './pages/admin/ManageUsersPage';
import ManageJobsPage from './pages/admin/ManageJobsPage';

function UnauthorizedPage() {
  const { role } = useAuth();
  const dashboardPath =
    role === 'technician'
      ? '/technician/dashboard'
      : role === 'admin'
      ? '/admin/dashboard'
      : '/customer/dashboard';

  return (
    <EmptyState
      title="Access Restricted"
      description="Your account role does not have permission to view this page."
      action={
        <Link to={dashboardPath} className="btn btn-primary">
          Go to My Dashboard
        </Link>
      }
    />
  );
}

function NotFoundPage() {
  return (
    <EmptyState
      title="Page Not Found"
      description="The page you requested could not be found."
      action={
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
      }
    />
  );
}

function AppContent() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/technicians" element={<TechniciansPage />} />
          <Route path="/technicians/:id" element={<TechnicianDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/jobs"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <MyJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/jobs/new"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <JobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/jobs/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <JobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/jobs/:id/quotes"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <JobQuotesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/profile"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/technician/dashboard"
            element={
              <ProtectedRoute allowedRoles={['technician']}>
                <TechnicianDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/technician/jobs"
            element={
              <ProtectedRoute allowedRoles={['technician']}>
                <AvailableJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/technician/quotes"
            element={
              <ProtectedRoute allowedRoles={['technician']}>
                <MyQuotesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/technician/profile"
            element={
              <ProtectedRoute allowedRoles={['technician']}>
                <TechnicianProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ManageUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/jobs"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <ManageJobsPage />
              </ProtectedRoute>
            }
          />

          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<Navigate to="/404" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;