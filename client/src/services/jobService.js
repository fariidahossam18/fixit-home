import { requestApi } from './apiClient';

const currentRole = () => localStorage.getItem('fixit_role') || '';

// One function for "get a list of jobs" - it calls the right endpoint for the logged-in role:
//   customer   -> GET /api/jobs/mine   (?status=&sort=)
//   technician -> GET /api/jobs/open   (jobs in the technician's category + areas)
//   admin      -> GET /api/admin/jobs  (?status=&category=&area=)
export function getJobs(params = {}, token = '') {
  const role = currentRole();

  if (params.mine === 'true' || role === 'customer') {
    return requestApi('/jobs/mine', {
      method: 'GET',
      token,
      params: { status: params.status, sort: params.sort },
    });
  }

  if (role === 'technician') {
    return requestApi('/jobs/open', {
      method: 'GET',
      token,
      params: { area: params.area, search: params.search, sort: params.sort, page: params.page, limit: 50 },
    });
  }

  return requestApi('/admin/jobs', {
    method: 'GET',
    token,
    params: { status: params.status, category: params.category, area: params.area },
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
    method: 'PUT',
    token,
    body: jobData,
  });
}

// Status changes have their own endpoints in the API
export function updateJobStatus(token, jobId, status) {
  const actions = { Cancelled: 'cancel', Completed: 'complete' };
  const action = actions[status];
  if (!action) {
    return Promise.reject(new Error(`Changing a job to "${status}" is not supported`));
  }
  return requestApi(`/jobs/${jobId}/${action}`, {
    method: 'PATCH',
    token,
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
