import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  SERVICE_CATEGORIES,
  COMMON_AREAS,
  SCHEMA_LIMITS,
} from '../../constants/enums';
import {
  getMyTechnicianProfile,
  saveMyTechnicianProfile,
} from '../../services/technicianService';
import { validateTechnicianProfileForm } from '../../utils/validators';
import { formatRating } from '../../utils/formatters';
import LoadingState from '../../components/common/LoadingState';
import AlertBanner from '../../components/common/AlertBanner';

function TechnicianProfilePage() {
  const { token, user } = useAuth();
  const [profileId, setProfileId] = useState('');
  const [name, setName] = useState((user && user.name) || '');
  const [category, setCategory] = useState(SERVICE_CATEGORIES[0]);
  const [bio, setBio] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('1');
  const [photoUrl, setPhotoUrl] = useState('');
  const [serviceAreas, setServiceAreas] = useState([COMMON_AREAS[0]]);
  const [customArea, setCustomArea] = useState('');
  const [visitFee, setVisitFee] = useState('100');
  const [isVerified, setIsVerified] = useState(false);
  const [ratingAverage, setRatingAverage] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setIsLoading(true);
      try {
        const res = await getMyTechnicianProfile(token);
        const tech = res && res.technician ? res.technician : res;
        if (active && tech && (tech._id || tech.id || tech.category)) {
          setProfileId(tech._id || tech.id || '');
          setName(tech.name || (user && user.name) || '');
          setCategory(tech.category || SERVICE_CATEGORIES[0]);
          setBio(tech.bio || '');
          setYearsOfExperience(
            tech.yearsOfExperience !== undefined && tech.yearsOfExperience !== null
              ? String(tech.yearsOfExperience)
              : '0'
          );
          setPhotoUrl(tech.photoUrl || '');
          setServiceAreas(
            Array.isArray(tech.serviceAreas) && tech.serviceAreas.length > 0
              ? tech.serviceAreas
              : []
          );
          setVisitFee(
            tech.visitFee !== undefined && tech.visitFee !== null
              ? String(tech.visitFee)
              : '0'
          );
          setIsVerified(Boolean(tech.isVerified));
          setRatingAverage(Number(tech.ratingAverage || 0));
          setRatingCount(Number(tech.ratingCount || 0));
        }
      } catch (err) {
        // Profile may not be created yet; user can fill and submit form
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [token]);

  const toggleArea = (areaName) => {
    setServiceAreas((prev) =>
      prev.includes(areaName)
        ? prev.filter((item) => item !== areaName)
        : [...prev, areaName]
    );
  };

  const handleAddCustomArea = () => {
    const trimmed = customArea.trim();
    if (!trimmed) return;
    const exists = serviceAreas.some(
      (a) => a.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      setServiceAreas((prev) => [...prev, trimmed]);
    }
    setCustomArea('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const values = {
      name,
      category,
      bio,
      yearsOfExperience,
      photoUrl,
      serviceAreas,
      visitFee,
    };

    const errors = validateTechnicianProfileForm(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      name: name.trim(),
      category,
      bio: bio.trim(),
      yearsOfExperience:
        yearsOfExperience === '' ? 0 : Number(yearsOfExperience),
      photoUrl: photoUrl.trim(),
      serviceAreas,
      visitFee: Number(visitFee),
    };

    setIsSaving(true);
    try {
      const saved = await saveMyTechnicianProfile(token, payload, profileId);
      const tech = saved && saved.technician ? saved.technician : saved;
      if (tech && (tech._id || tech.id)) {
        setProfileId(tech._id || tech.id);
      }
      setSuccessMessage('Technician profile saved.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not save technician profile.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading technician profile..." />;
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Technician Profile</h1>
          <p className="page-subtitle">
            {isVerified ? 'Verified Technician · ' : 'Pending Verification · '}
            {formatRating(ratingAverage, ratingCount)}
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '720px' }}>
        <AlertBanner type="error" message={errorMessage} />
        <AlertBanner type="success" message={successMessage} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="tech-prof-name" className="form-label">
                Display Name
              </label>
              <input
                id="tech-prof-name"
                type="text"
                className="form-control"
                maxLength={SCHEMA_LIMITS.userNameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {fieldErrors.name && (
                <span className="form-error">{fieldErrors.name}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tech-prof-category" className="form-label">
                Service Category
              </label>
              <select
                id="tech-prof-category"
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <span className="form-error">{fieldErrors.category}</span>
              )}
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="tech-prof-fee" className="form-label">
                Visit Fee (EGP)
              </label>
              <input
                id="tech-prof-fee"
                type="number"
                min={SCHEMA_LIMITS.visitFeeMin}
                step="1"
                className="form-control"
                value={visitFee}
                onChange={(e) => setVisitFee(e.target.value)}
              />
              {fieldErrors.visitFee && (
                <span className="form-error">{fieldErrors.visitFee}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="tech-prof-exp" className="form-label">
                Years of Experience ({SCHEMA_LIMITS.technicianExpMin}–
                {SCHEMA_LIMITS.technicianExpMax})
              </label>
              <input
                id="tech-prof-exp"
                type="number"
                min={SCHEMA_LIMITS.technicianExpMin}
                max={SCHEMA_LIMITS.technicianExpMax}
                className="form-control"
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
              />
              {fieldErrors.yearsOfExperience && (
                <span className="form-error">{fieldErrors.yearsOfExperience}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tech-prof-photo" className="form-label">
              Photo URL (Optional)
            </label>
            <input
              id="tech-prof-photo"
              type="url"
              className="form-control"
              placeholder="https://example.com/photo.jpg"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />
            {fieldErrors.photoUrl && (
              <span className="form-error">{fieldErrors.photoUrl}</span>
            )}
          </div>

          <div className="form-group">
            <span className="form-label">Service Areas</span>
            <div className="area-tags" style={{ marginTop: '6px' }}>
              {COMMON_AREAS.map((areaName) => {
                const checked = serviceAreas.includes(areaName);
                return (
                  <label key={areaName} className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleArea(areaName)}
                    />
                    <span>{areaName}</span>
                  </label>
                );
              })}
            </div>

            <div className="photo-input-row" style={{ marginTop: '10px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Add another area (e.g. Tagammoa)"
                value={customArea}
                onChange={(e) => setCustomArea(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleAddCustomArea}
              >
                Add Area
              </button>
            </div>

            {serviceAreas.length > 0 && (
              <p className="page-subtitle" style={{ marginTop: '6px' }}>
                Selected: <strong>{serviceAreas.join(', ')}</strong>
              </p>
            )}
            {fieldErrors.serviceAreas && (
              <span className="form-error">{fieldErrors.serviceAreas}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="tech-prof-bio" className="form-label">
              Bio (Max {SCHEMA_LIMITS.technicianBioMax} chars)
            </label>
            <textarea
              id="tech-prof-bio"
              rows="4"
              className="form-control"
              maxLength={SCHEMA_LIMITS.technicianBioMax}
              placeholder="Summarize your experience, tools, and specialties..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            {fieldErrors.bio && (
              <span className="form-error">{fieldErrors.bio}</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Technician Profile'}
          </button>
        </form>
      </div>
    </section>
  );
}

export default TechnicianProfilePage;