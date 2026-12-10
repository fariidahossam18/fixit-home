import React from 'react';
import { Link } from 'react-router-dom';
import { SERVICE_CATEGORIES } from '../../constants/enums';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <h3 className="footer-brand">FixIt Home</h3>
          <p className="footer-text">
            Reliable home repairs and service bookings connecting homeowners with verified technicians.
          </p>
        </div>

        <div>
          <h4 className="footer-heading">Categories</h4>
          <ul className="footer-list">
            {SERVICE_CATEGORIES.map((category) => (
              <li key={category}>
                <Link to={`/technicians?category=${encodeURIComponent(category)}`}>
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="footer-heading">Quick Links</h4>
          <ul className="footer-list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/technicians">Browse Technicians</Link></li>
            <li><Link to="/login">Login</Link></li>
            <li><Link to="/register">Create Account</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <span>FixIt Home Platform — NETW708 Frontend</span>
      </div>
    </footer>
  );
}

export default Footer;