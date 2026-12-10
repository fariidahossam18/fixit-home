import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { COMMON_AREAS, SCHEMA_LIMITS } from '../../constants/enums';
import {
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from '../../services/authService';
import AlertBanner from '../../components/common/AlertBanner';

function CustomerProfilePage() {
  const { token, user, setUser } = useAuth();

  const [name, setName] = useState((user && user.name) || '');
  const [phone, setPhone] = useState((user && user.phone) || '');
  const [addressArea, setAddressArea] = useState(
    (user && user.address && user.address.area) || ''
  );
  const [addressStreet, setAddressStreet] = useState(
    (user && user.address && user.address.street) || ''
  );

  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function syncProfile() {
      if (!token) return;
      try {
        const res = await getCurrentUserProfile(token);
        const profile = res && res.user ? res.user : res;
        if (active && profile) {
          setName(profile.name || '');
          setPhone(profile.phone || '');
          setAddressArea((profile.address && profile.address.area) || '');
          setAddressStreet((profile.address && profile.address.street) || '');
          setUser(profile);
        }
      } catch (err) {
        // Keep locally stored user values if /users/me isn't wired yet
      }
    }
    syncProfile();
    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const trimmedName = name.trim();
    const digitsPhone = phone.trim();

    if (
      trimmedName.length < SCHEMA_LIMITS.userNameMin ||
      trimmedName.length > SCHEMA_LIMITS.userNameMax
    ) {
      setErrorMessage(
        `Name must be ${SCHEMA_LIMITS.userNameMin} to ${SCHEMA_LIMITS.userNameMax} characters.`
      );
      return;
    }

    if (
      !/^\d+$/.test(digitsPhone) ||
      digitsPhone.length < SCHEMA_LIMITS.phoneMinDigits ||
      digitsPhone.length > SCHEMA_LIMITS.phoneMaxDigits
    ) {
      setErrorMessage(
        `Phone must be ${SCHEMA_LIMITS.phoneMinDigits} to ${SCHEMA_LIMITS.phoneMaxDigits} digits.`
      );
      return;
    }

    const payload = {
      name: trimmedName,
      phone: digitsPhone,
      address: {
        area: addressArea.trim(),
        street: addressStreet.trim(),
      },
    };

    setIsSaving(true);
    try {
      const updated = await updateCurrentUserProfile(token, payload);
      const nextUser = updated && updated.user ? updated.user : updated;
      if (nextUser) {
        setUser({ ...(user || {}), ...nextUser });
      }
      setSuccessMessage('Profile updated successfully.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customer Profile</h1>
          <p className="page-subtitle">
            Keep your contact phone number and home address up to date.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '580px' }}>
        <AlertBanner type="error" message={errorMessage} />
        <AlertBanner type="success" message={successMessage} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="prof-name" className="form-label">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              className="form-control"
              maxLength={SCHEMA_LIMITS.userNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="prof-phone" className="form-label">
              Phone Number (Digits Only)
            </label>
            <input
              id="prof-phone"
              type="tel"
              className="form-control"
              maxLength={SCHEMA_LIMITS.phoneMaxDigits}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="prof-area" className="form-label">
                Area
              </label>
              <select
                id="prof-area"
                className="form-control"
                value={addressArea}
                onChange={(e) => setAddressArea(e.target.value)}
              >
                <option value="">Select Area</option>
                {COMMON_AREAS.map((areaItem) => (
                  <option key={areaItem} value={areaItem}>
                    {areaItem}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="prof-street" className="form-label">
                Street Address
              </label>
              <input
                id="prof-street"
                type="text"
                className="form-control"
                maxLength={SCHEMA_LIMITS.addressStreetMax}
                value={addressStreet}
                onChange={(e) => setAddressStreet(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default CustomerProfilePage;