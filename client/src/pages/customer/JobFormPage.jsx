import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SERVICE_CATEGORIES } from '../../constants/enums';
import {
  createJobRequest,
  getJobById,
  updateJobRequest,
} from '../../services/jobService';
import JobForm from '../../components/jobs/JobForm';
import LoadingState from '../../components/common/LoadingState';
import AlertBanner from '../../components/common/AlertBanner';

function JobFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const isEditMode = Boolean(id);
  const queryCategory = searchParams.get('category');
  const initialCategory =
    queryCategory && SERVICE_CATEGORIES.includes(queryCategory)
      ? queryCategory
      : SERVICE_CATEGORIES[0];

  const [initialValues, setInitialValues] = useState({
    category: initialCategory,
  });
  const [isLoadingJob, setIsLoadingJob] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadJobForEdit() {
      if (!isEditMode) return;
      setIsLoadingJob(true);
      setServerError('');
      try {
        const res = await getJobById(id, token);
        const jobData = res && res.job ? res.job : res;
        if (active && jobData) {
          setInitialValues(jobData);
        }
      } catch (err) {
        if (active) {
          setServerError(err.message || 'Could not load job details for editing.');
        }
      } finally {
        if (active) {
          setIsLoadingJob(false);
        }
      }
    }

    loadJobForEdit();
    return () => {
      active = false;
    };
  }, [id, isEditMode, token]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    try {
      if (isEditMode) {
        await updateJobRequest(token, id, payload);
      } else {
        await createJobRequest(token, payload);
      }
      navigate('/customer/jobs');
    } catch (err) {
      setServerError(err.message || 'Failed to save job request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingJob) {
    return <LoadingState message="Loading job request..." />;
  }

  return (
    <section>
      <div style={{ marginBottom: '14px' }}>
        <Link to="/customer/jobs">Back to My Job Requests</Link>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEditMode ? 'Edit Job Request' : 'Create Job Request'}
          </h1>
          <p className="page-subtitle">
            {isEditMode
              ? 'Update details for your open job request.'
              : 'Share what needs fixing so matching technicians can send quotes.'}
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '760px' }}>
        <AlertBanner type="error" message={serverError} />
        <JobForm
          initialValues={initialValues}
          onSubmit={handleSubmit}
          submitLabel={isEditMode ? 'Save Changes' : 'Post Job Request'}
          isSubmitting={isSubmitting}
        />
      </div>
    </section>
  );
}

export default JobFormPage;