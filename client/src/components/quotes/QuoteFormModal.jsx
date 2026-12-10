import React, { useState, useEffect } from 'react';
import { SCHEMA_LIMITS } from '../../constants/enums';
import { validateQuoteForm } from '../../utils/validators';
import { formatDate } from '../../utils/formatters';
import AlertBanner from '../common/AlertBanner';

function toDateInput(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

function QuoteFormModal({
  isOpen,
  job = null,
  initialQuote = null,
  onClose,
  onSubmit,
  isSubmitting = false,
  errorMessage = '',
}) {
  const [price, setPrice] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialQuote) {
      setPrice(
        initialQuote.price !== undefined && initialQuote.price !== null
          ? String(initialQuote.price)
          : ''
      );
      setEstimatedHours(
        initialQuote.estimatedHours !== undefined &&
          initialQuote.estimatedHours !== null
          ? String(initialQuote.estimatedHours)
          : ''
      );
      setVisitDate(toDateInput(initialQuote.visitDate));
      setMessage(initialQuote.message || '');
    } else {
      setPrice('');
      setEstimatedHours('1');
      setVisitDate(toDateInput(job && job.preferredDate));
      setMessage('');
    }
    setFieldErrors({});
  }, [isOpen, initialQuote, job]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialQuote && (initialQuote._id || initialQuote.id));

  const handleSubmit = (e) => {
    e.preventDefault();
    const values = {
      price,
      estimatedHours,
      visitDate,
      message,
    };

    const errors = validateQuoteForm(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      price: Number(price),
      visitDate,
      message: message.trim(),
    };

    if (estimatedHours !== '') {
      payload.estimatedHours = Number(estimatedHours);
    }

    if (!isEditing && job) {
      payload.jobRequest = job._id || job.id;
    }

    onSubmit(payload);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Quote' : 'Submit Quote'}
    >
      <div className="card modal-card">
        <div className="modal-header">
          <h2 style={{ margin: 0 }}>
            {isEditing ? 'Edit Pending Quote' : 'Submit a Quote'}
          </h2>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>

        {job && (
          <p className="page-subtitle" style={{ marginBottom: '16px' }}>
            Job: <strong>{job.title}</strong> ({job.category} · {job.area} ·
            Preferred {formatDate(job.preferredDate)})
          </p>
        )}

        <AlertBanner type="error" message={errorMessage} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid-2">
            <div className="form-group">
              <label htmlFor="quote-price" className="form-label">
                Price (EGP)
              </label>
              <input
                id="quote-price"
                type="number"
                min={SCHEMA_LIMITS.quotePriceMin}
                step="0.01"
                className="form-control"
                placeholder="e.g. 450"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
              {fieldErrors.price && (
                <span className="form-error">{fieldErrors.price}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="quote-hours" className="form-label">
                Estimated Hours ({SCHEMA_LIMITS.quoteHoursMin}–
                {SCHEMA_LIMITS.quoteHoursMax})
              </label>
              <input
                id="quote-hours"
                type="number"
                min={SCHEMA_LIMITS.quoteHoursMin}
                max={SCHEMA_LIMITS.quoteHoursMax}
                step="0.5"
                className="form-control"
                placeholder="e.g. 2"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
              />
              {fieldErrors.estimatedHours && (
                <span className="form-error">{fieldErrors.estimatedHours}</span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="quote-visit-date" className="form-label">
              Proposed Visit Date
            </label>
            <input
              id="quote-visit-date"
              type="date"
              className="form-control"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
            {fieldErrors.visitDate && (
              <span className="form-error">{fieldErrors.visitDate}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="quote-message" className="form-label">
              Message to Customer (Max {SCHEMA_LIMITS.quoteMessageMax} chars)
            </label>
            <textarea
              id="quote-message"
              rows="3"
              className="form-control"
              placeholder="Explain what is included, parts needed, or arrival details..."
              maxLength={SCHEMA_LIMITS.quoteMessageMax}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {fieldErrors.message && (
              <span className="form-error">{fieldErrors.message}</span>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isEditing
                ? 'Save Quote'
                : 'Send Quote'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default QuoteFormModal;