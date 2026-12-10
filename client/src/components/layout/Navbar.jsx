import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Navbar() {
  const { isAuthenticated, role, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand-logo" onClick={closeMenu}>
          FixIt Home
        </Link>

        <button
          type="button"
          className="nav-toggle btn btn-outline"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav className={`nav-links ${menuOpen ? 'is-open' : ''}`}>
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Home
          </NavLink>
          <NavLink to="/technicians" className="nav-link" onClick={closeMenu}>
            Technicians
          </NavLink>

          {role === 'customer' && (
            <>
              <NavLink to="/customer/dashboard" className="nav-link" onClick={closeMenu}>
                Dashboard
              </NavLink>
              <NavLink to="/customer/jobs" className="nav-link" onClick={closeMenu}>
                My Jobs
              </NavLink>
              <NavLink to="/customer/jobs/new" className="nav-link" onClick={closeMenu}>
                Post Job
              </NavLink>
              <NavLink to="/customer/profile" className="nav-link" onClick={closeMenu}>
                Profile
              </NavLink>
            </>
          )}

          {role === 'technician' && (
            <>
              <NavLink to="/technician/dashboard" className="nav-link" onClick={closeMenu}>
                Dashboard
              </NavLink>
              <NavLink to="/technician/jobs" className="nav-link" onClick={closeMenu}>
                Available Jobs
              </NavLink>
              <NavLink to="/technician/quotes" className="nav-link" onClick={closeMenu}>
                My Quotes
              </NavLink>
              <NavLink to="/technician/profile" className="nav-link" onClick={closeMenu}>
                Profile
              </NavLink>
            </>
          )}

          {role === 'admin' && (
            <>
              <NavLink to="/admin/dashboard" className="nav-link" onClick={closeMenu}>
                Dashboard
              </NavLink>
              <NavLink to="/admin/users" className="nav-link" onClick={closeMenu}>
                Users & Techs
              </NavLink>
              <NavLink to="/admin/jobs" className="nav-link" onClick={closeMenu}>
                All Jobs
              </NavLink>
            </>
          )}

          <div className="nav-auth-actions">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="btn btn-outline" onClick={closeMenu}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary" onClick={closeMenu}>
                  Register
                </Link>
              </>
            ) : (
              <>
                <span className="nav-user-pill">
                  {user && user.name ? user.name : role} ({role})
                </span>
                <button type="button" className="btn btn-outline" onClick={handleLogout}>
                  Logout
                </button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;