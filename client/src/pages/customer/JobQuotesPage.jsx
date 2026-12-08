import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getJobById } from '../../services/jobService';
import { getQuotes, respondToQuote } from '../../services/quoteService';
import QuoteCard from '../../components/quotes/QuoteCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';
import { formatDate } from '../../utils/formatters';

function JobQuotesPage() {
  const { id } = useParams();
  const { token } = useAuth();

  const [job, setJob] = useState(null);
  const [quotes, setQuotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyQuoteId, setBusyQuoteId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadJobAndQuotes = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [jobRes, quotesRes] = await Promise.all([
        getJobById(id, token),
        getQuotes({ jobRequest: id }, token),
      ]);

      const jobData = jobRes && jobRes.job ? jobRes.job : jobRes;
      const quoteList = Array.isArray(quotesRes)
        ? quotesRes
        : (quotesRes && (quotesRes.quotes || quotesRes.data)) || [];

      setJob(jobData || null);
      setQuotes(quoteList);
    } catch (err) {
      setErrorMessage(err.message || 'Could not load job quotes.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadJobAndQuotes();
  }, [id, token]);

  const handleRespond = async (quoteId, nextStatus) => {
    setBusyQuoteId(quoteId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await respondToQuote(token, quoteId, nextStatus);
      if (nextStatus === 'Accepted') {
        setQuotes((prev) =>
          prev.map((q) => {
            const currentId = q._id || q.id;
            if (currentId === quoteId) return { ...q, status: 'Accepted' };
            if (q.status === 'Pending') return { ...q, status: 'Rejected' };
            return q;
          })
        );
        setJob((prev) => (prev ? { ...prev, status: 'Accepted' } : prev));
        setSuccessMessage('Quote accepted! Other pending quotes on this job were rejected.');
      } else {
        setQuotes((prev) =>
          prev.map((q) =>
            (q._id || q.id) === quoteId ? { ...q, status: 'Rejected' } : q
          )
        );
        setSuccessMessage('Quote rejected.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Could not update quote status.');
    } finally {
      setBusyQuoteId('');
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading quotes for this job..." />;
  }

  const canRespondToQuotes =
    job && (job.status === 'Open' || job.status === 'Quoted');

  return (
    <section>
      <div style={{ marginBottom: '14px' }}>
        <Link to="/customer/jobs">Back to My Job Requests</Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            {job && job.title ? `Quotes — ${job.title}` : 'Job Quotes'}
          </h1>
          {job && (
            <p className="page-subtitle">
              {job.category} · {job.area} · Preferred {formatDate(job.preferredDate)} (
              {job.timeWindow})
            </p>
          )}
        </div>
        {job && <StatusBadge status={job.status} />}
      </div>

      <AlertBanner type="error" message={errorMessage} />
      <AlertBanner type="success" message={successMessage} />

      {quotes.length === 0 ? (
        <EmptyState
          title="No quotes received yet"
          description="Technicians matching your category and area can submit quotes once connected to your backend."
        />
      ) : (
        <div className="grid-2">
          {quotes.map((quote) => {
            const qId = quote._id || quote.id;
            return (
              <QuoteCard
                key={qId}
                quote={quote}
                canRespond={canRespondToQuotes}
                isBusy={busyQuoteId === qId}
                onAccept={(targetId) => handleRespond(targetId, 'Accepted')}
                onReject={(targetId) => handleRespond(targetId, 'Rejected')}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

export default JobQuotesPage;