import { requestApi } from './apiClient';

// Quotes of one job (customer)  -> GET /api/jobs/:id/quotes
// My quotes (technician)        -> GET /api/quotes/mine
export function getQuotes(params = {}, token = '') {
  if (params.jobRequest) {
    return requestApi(`/jobs/${params.jobRequest}/quotes`, {
      method: 'GET',
      token,
      params: { sort: params.sort },
    });
  }
  return requestApi('/quotes/mine', {
    method: 'GET',
    token,
    params: { status: params.status },
  });
}

export function createQuote(token, quoteData) {
  return requestApi('/quotes', {
    method: 'POST',
    token,
    body: quoteData,
  });
}

export function updateQuote(token, quoteId, quoteData) {
  return requestApi(`/quotes/${quoteId}`, {
    method: 'PUT',
    token,
    body: quoteData,
  });
}

// Accept / Reject (customer) and Withdraw (technician) each have their own endpoint
export function respondToQuote(token, quoteId, status) {
  const actions = { Accepted: 'accept', Rejected: 'reject', Withdrawn: 'withdraw' };
  const action = actions[status];
  if (!action) {
    return Promise.reject(new Error(`Changing a quote to "${status}" is not supported`));
  }
  return requestApi(`/quotes/${quoteId}/${action}`, {
    method: 'PATCH',
    token,
  });
}

export function deleteQuote(token, quoteId) {
  return requestApi(`/quotes/${quoteId}`, {
    method: 'DELETE',
    token,
  });
}
