import { requestApi } from './apiClient';

export function getQuotes(params = {}, token = '') {
  return requestApi('/quotes', {
    method: 'GET',
    params,
    token,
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
    method: 'PATCH',
    token,
    body: quoteData,
  });
}

export function respondToQuote(token, quoteId, status) {
  return requestApi(`/quotes/${quoteId}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  });
}

export function deleteQuote(token, quoteId) {
  return requestApi(`/quotes/${quoteId}`, {
    method: 'DELETE',
    token,
  });
}