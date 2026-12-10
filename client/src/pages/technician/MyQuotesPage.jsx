import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { QUOTE_STATUSES } from '../../constants/enums';
import {
  getQuotes,
  updateQuote,
  respondToQuote,
} from '../../services/quoteService';
import QuoteFormModal from '../../components/quotes/QuoteFormModal';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatEgp, formatDate } from '../../utils/formatters';

function MyQuotesPage() {
  const { token } = useAuth();
  const [quotes, setQuotes] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [busyQuoteId, setBusyQuoteId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [editingQuote, setEditingQuote] = useState(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const loadQuotes = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const res = await getQuotes({ mine: 'true' }, token);
      const list = Array.isArray(res)
        ? res
        : (res && (res.quotes || res.data)) || [];
      setQuotes(list);
    } catch (err) {
      setErrorMessage(err.message || 'Could not load your quotes.');
      setQuotes([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes();
  }, [token]);

  const handleSaveEditedQuote = async (updatedFields) => {
    if (!editingQuote) return;
    const quoteId = editingQuote._id || editingQuote.id;
    setIsSavingEdit(true);
    setEditError('');
    setSuccessMessage('');

    try {
      await updateQuote(token, quoteId, updatedFields);
      setQuotes((prev) =>
        prev.map((q) =>
          (q._id || q.id) === quoteId ? { ...q, ...updatedFields } : q
        )
      );
      setEditingQuote(null);
      setSuccessMessage('Pending quote updated.');
    } catch (err) {
      setEditError(err.message || 'Could not update quote.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleWithdrawQuote = async (quoteId) => {
    setBusyQuoteId(quoteId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await respondToQuote(token, quoteId, 'Withdrawn');
      setQuotes((prev) =>
        prev.map((q) =>
          (q._id || q.id) === quoteId ? { ...q, status: 'Withdrawn' } : q
        )
      );
      setSuccessMessage('Quote withdrawn.');
    } catch (err) {
      setErrorMessage(err.message || 'Could not withdraw quote.');
    } finally {
      setBusyQuoteId('');
    }
  };

  const filteredQuotes = useMemo(() => {
    if (!statusFilter) return quotes;
    return quotes.filter((q) => q.status === statusFilter);
  }, [quotes, statusFilter]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Quotes</h1>
          <p className="page-subtitle">
            Track submitted quotes and edit or withdraw pending offers.
          </p>
        </div>
      </div>

      <div className="card filter-bar">
        <div className="form-group filter-group" style={{ maxWidth: '280px' }}>
          <label htmlFor="quote-status-filter" className="form-label">
            Filter by Quote Status
          </label>
          <select
            id="quote-status-filter"
            className="form-control"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {QUOTE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <AlertBanner type="error" message={errorMessage} />
      <AlertBanner type="success" message={successMessage} />

      {isLoading ? (
        <LoadingState message="Loading your submitted quotes..." />
      ) : filteredQuotes.length === 0 ? (
        <EmptyState
          title="No quotes found"
          description="Browse available open jobs to submit your first quote."
        />
      ) : (
        <div className="grid-2">
          {filteredQuotes.map((quote) => {
            const qId = quote._id || quote.id;
            const jobObj =
              quote.jobRequest && typeof quote.jobRequest === 'object'
                ? quote.jobRequest
                : null;
            const jobLabel = jobObj && jobObj.title ? jobObj.title : 'Job Request';
            const isPending = quote.status === 'Pending';
            const isBusy = busyQuoteId === qId;

            return (
              <article key={qId} className="card quote-card">
                <div className="job-card-top">
                  <div>
                    <h3 className="job-title">{jobLabel}</h3>
                    {jobObj && (
                      <p className="tech-rating">
                        {jobObj.category ? `${jobObj.category} · ` : ''}
                        {jobObj.area || ''}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={quote.status} />
                </div>

                <div className="quote-metrics">
                  <div>
                    <span className="meta-label">Price:</span>{' '}
                    <strong className="quote-price">{formatEgp(quote.price)}</strong>
                  </div>
                  {quote.estimatedHours !== undefined &&
                    quote.estimatedHours !== null && (
                      <div>
                        <span className="meta-label">Est. Hours:</span>{' '}
                        <strong>{quote.estimatedHours} hrs</strong>
                      </div>
                    )}
                  <div>
                    <span className="meta-label">Proposed Visit:</span>{' '}
                    <strong>{formatDate(quote.visitDate)}</strong>
                  </div>
                </div>

                {quote.message && <p className="job-desc">{quote.message}</p>}

                {isPending && (
                  <div className="job-card-actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={isBusy}
                      onClick={() => {
                        setEditError('');
                        setEditingQuote(quote);
                      }}
                    >
                      Edit Quote
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={isBusy}
                      onClick={() => handleWithdrawQuote(qId)}
                    >
                      {isBusy ? 'Withdrawing...' : 'Withdraw'}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <QuoteFormModal
        isOpen={Boolean(editingQuote)}
        initialQuote={editingQuote}
        onClose={() => setEditingQuote(null)}
        onSubmit={handleSaveEditedQuote}
        isSubmitting={isSavingEdit}
        errorMessage={editError}
      />
    </section>
  );
}

export default MyQuotesPage;