import React, { useState, useEffect } from 'react';
import {
  SERVICE_CATEGORIES,
  COMMON_AREAS,
  TIME_WINDOWS,
  SCHEMA_LIMITS,
} from '../../constants/enums';
import { validateJobRequestForm } from '../../utils/validators';
import AlertBanner from '../common/AlertBanner';

function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

function JobForm({
  initialValues = {},
  onSubmit,
  submitLabel = 'Submit Job Request',
  isSubmitting = false,
  serverError = '',
}) {
  const [title, setTitle] = useState(initialValues.title || '');
  const [category, setCategory] = useState(
    initialValues.category || SERVICE_CATEGORIES[0]
  );
  const [description, setDescription] = useState(initialValues.description || '');
  const [area, setArea] = useState(initialValues.area || COMMON_AREAS[0]);
  const [address, setAddress] = useState(initialValues.address || '');
  const [preferredDate, setPreferredDate] = useState(
    toDateInputValue(initialValues.preferredDate)
  );
  const [timeWindow, setTimeWindow] = useState(
    initialValues.timeWindow || TIME_WINDOWS[0]
  );
  const [photos, setPhotos] = useState(
    Array.isArray(initialValues.photos) ? initialValues.photos : []
  );
  const [photoInput, setPhotoInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    setTitle(initialValues.title || '');
    setCategory(initialValues.category || SERVICE_CATEGORIES[0]);
    setDescription(initialValues.description || '');
    setArea(initialValues.area || COMMON_AREAS[0]);
    setAddress(initialValues.address || '');
    setPreferredDate(toDateInputValue(initialValues.preferredDate));
    setTimeWindow(initialValues.timeWindow || TIME_WINDOWS[0]);
    setPhotos(Array.isArray(initialValues.photos) ? initialValues.photos : []);
  }, [initialValues]);

  const handleAddPhoto = () => {
    const trimmedUrl = photoInput.trim();
    if (!trimmedUrl) return;
    if (photos.length >= SCHEMA_LIMITS.jobPhotosMax) {
      setFieldErrors((prev) => ({
        ...prev,
        photos: `Maximum of ${SCHEMA_LIMITS.jobPhotosMax} photos allowed.`,
      }));
      return;
    }
    setPhotos((prev) => [...prev, trimmedUrl]);
    setPhotoInput('');
    setFieldErrors((prev) => ({ ...prev, photos: '' }));
  };

  const handleRemovePhoto = (indexToRemove) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const values = {
      title,
      category,
      description,
      area,
      address,
      preferredDate,
      timeWindow,
      photos,
    };

    const errors = validateJobRequestForm(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      title: title.trim(),
      category,
      description: description.trim(),
      area: area.trim(),
      preferredDate,
      timeWindow,
      photos,
    };

    if (address.trim()) {
      payload.address = address.trim();
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleFormSubmit} noValidate>
      <AlertBanner type="error" message={serverError} />

      <div className="form-group">
        <label htmlFor="job-title" className="form-label">
          Job Title
        </label>
        <input
          id="job-title"
          type="text"
          className="form-control"
          placeholder="e.g. Leaking kitchen sink pipe"
          maxLength={SCHEMA_LIMITS.jobTitleMax}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {fieldErrors.title && <span className="form-error">{fieldErrors.title}</span>}
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label htmlFor="job-category" className="form-label">
            Service Category
          </label>
          <select
            id="job-category"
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

        <div className="form-group">
          <label htmlFor="job-area" className="form-label">
            Area
          </label>
          <select
            id="job-area"
            className="form-control"
            value={area}
            onChange={(e) => setArea(e.target.value)}
          >
            {COMMON_AREAS.map((areaItem) => (
              <option key={areaItem} value={areaItem}>
                {areaItem}
              </option>
            ))}
          </select>
          {fieldErrors.area && <span className="form-error">{fieldErrors.area}</span>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="job-address" className="form-label">
          Street Address (Optional)
        </label>
        <input
          id="job-address"
          type="text"
          className="form-control"
          placeholder="Building number, street, apartment"
          maxLength={SCHEMA_LIMITS.addressStreetMax}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        {fieldErrors.address && (
          <span className="form-error">{fieldErrors.address}</span>
        )}
      </div>

      <div className="grid-2">
        <div className="form-group">
          <label htmlFor="job-date" className="form-label">
            Preferred Date
          </label>
          <input
            id="job-date"
            type="date"
            className="form-control"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
          {fieldErrors.preferredDate && (
            <span className="form-error">{fieldErrors.preferredDate}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="job-window" className="form-label">
            Time Window
          </label>
          <select
            id="job-window"
            className="form-control"
            value={timeWindow}
            onChange={(e) => setTimeWindow(e.target.value)}
          >
            {TIME_WINDOWS.map((win) => (
              <option key={win} value={win}>
                {win}
              </option>
            ))}
          </select>
          {fieldErrors.timeWindow && (
            <span className="form-error">{fieldErrors.timeWindow}</span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="job-description" className="form-label">
          Problem Description
        </label>
        <textarea
          id="job-description"
          rows="4"
          className="form-control"
          placeholder="Describe what needs repair, symptoms, or access notes..."
          maxLength={SCHEMA_LIMITS.jobDescriptionMax}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {fieldErrors.description && (
          <span className="form-error">{fieldErrors.description}</span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="job-photo-url" className="form-label">
          Job Photos ({photos.length}/{SCHEMA_LIMITS.jobPhotosMax} URLs)
        </label>
        <div className="photo-input-row">
          <input
            id="job-photo-url"
            type="url"
            className="form-control"
            placeholder="https://example.com/repair-photo.jpg"
            value={photoInput}
            onChange={(e) => setPhotoInput(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-outline"
            onClick={handleAddPhoto}
            disabled={photos.length >= SCHEMA_LIMITS.jobPhotosMax}
          >
            Add Photo
          </button>
        </div>
        {fieldErrors.photos && <span className="form-error">{fieldErrors.photos}</span>}

        {photos.length > 0 && (
          <div className="photo-preview-list">
            {photos.map((url, idx) => (
              <div key={`${url}-${idx}`} className="photo-preview-item">
                <img src={url} alt={`Preview ${idx + 1}`} className="job-photo-thumb" />
                <button
                  type="button"
                  className="btn btn-danger photo-remove-btn"
                  onClick={() => handleRemovePhoto(idx)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}

export default JobForm;