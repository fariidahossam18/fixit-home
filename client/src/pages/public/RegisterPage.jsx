import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { COMMON_AREAS, SCHEMA_LIMITS } from '../../constants/enums';
import { validateRegistrationForm } from '../../utils/validators';
import AlertBanner from '../../components/common/AlertBanner';

const REGISTER_ROLES = ['customer', 'technician'];

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('customer');
  const [addressArea, setAddressArea] = useState('');
  const [addressStreet, setAddressStreet] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSuccessMessage('');

    const errors = validateRegistrationForm({
      name,
      email,
      password,
      phone,
      role,
      addressArea,
      addressStreet,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone.trim(),
      role,
    };

    if (addressArea.trim() || addressStreet.trim()) {
      payload.address = {
        area: addressArea.trim(),
        street: addressStreet.trim(),
      };
    }

    setIsSubmitting(true);
    try {
      const data = await register(payload);
      if (data && data.token) {
        const target =
          (data.role || role) === 'technician'
            ? '/technician/profile'
            : '/customer/dashboard';
        navigate(target, { replace: true });
      } else {
        setSuccessMessage('Account created successfully. You can now log in.');
        setTimeout(() => navigate('/login'), 1200);
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not register account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="card auth-card">
        <h1 className="page-title">Create Account</h1>
        <p className="page-subtitle">
          Join FixIt Home as a customer booking repairs or a service technician.
        </p>

        <AlertBanner type="error" message={submitError} />
        <AlertBanner type="success" message={successMessage} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              className="form-control"
              placeholder="e.g. Nour Hassan"
              maxLength={SCHEMA_LIMITS.userNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              className="form-control"
              placeholder="8+ characters with letters and numbers"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && (
              <span className="form-error">{fieldErrors.password}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="reg-phone" className="form-label">
              Phone Number (Digits Only)
            </label>
            <input
              id="reg-phone"
              type="tel"
              className="form-control"
              placeholder="01012345678"
              maxLength={SCHEMA_LIMITS.phoneMaxDigits}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            />
            {fieldErrors.phone && <span className="form-error">{fieldErrors.phone}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-role" className="form-label">
              Account Role
            </label>
            <select
              id="reg-role"
              className="form-control"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {REGISTER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r === 'customer' ? 'Customer (Book Home Repairs)' : 'Technician (Provide Services)'}
                </option>
              ))}
            </select>
            {fieldErrors.role && <span className="form-error">{fieldErrors.role}</span>}
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="reg-area" className="form-label">
                Area (Optional)
              </label>
              <select
                id="reg-area"
                className="form-control"
                value={addressArea}
                onChange={(e) => setAddressArea(e.target.value)}
              >
                <option value="">Select Area</option>
                {COMMON_AREAS.map((areaName) => (
                  <option key={areaName} value={areaName}>
                    {areaName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="reg-street" className="form-label">
                Street Address (Optional)
              </label>
              <input
                id="reg-street"
                type="text"
                className="form-control"
                placeholder="Street, building, apt"
                maxLength={SCHEMA_LIMITS.addressStreetMax}
                value={addressStreet}
                onChange={(e) => setAddressStreet(e.target.value)}
              />
              {fieldErrors.addressStreet && (
                <span className="form-error">{fieldErrors.addressStreet}</span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating account...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer-text">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </section>
  );
}

export default RegisterPage;