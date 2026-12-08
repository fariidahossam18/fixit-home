import { requestApi } from './apiClient';

export function getJobs(params = {}, token = '') {
  return requestApi('/jobs', {
    method: 'GET',
    params,
    token,
  });
}

export function getJobById(jobId, token = '') {
  return requestApi(`/jobs/${jobId}`, {
    method: 'GET',
    token,
  });
}

export function createJobRequest(token, jobData) {
  return requestApi('/jobs', {
    method: 'POST',
    token,
    body: jobData,
  });
}

export function updateJobRequest(token, jobId, jobData) {
  return requestApi(`/jobs/${jobId}`, {
    method: 'PATCH',
    token,
    body: jobData,
  });
}

export function updateJobStatus(token, jobId, status) {
  return requestApi(`/jobs/${jobId}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  });
}

export function submitJobReview(token, jobId, reviewData) {
  return requestApi(`/jobs/${jobId}/review`, {
    method: 'POST',
    token,
    body: reviewData,
  });
}

export function deleteJobRequest(token, jobId) {
  return requestApi(`/jobs/${jobId}`, {
    method: 'DELETE',
    token,
  });
}