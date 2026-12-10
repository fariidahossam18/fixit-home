import { requestApi } from './apiClient';

// The backend expects area/street at the top level (not inside "address")
function flattenAddress(data) {
  const { address, ...rest } = data || {};
  if (address) {
    rest.area = address.area || '';
    rest.street = address.street || '';
  }
  return rest;
}

export function registerUser(userData) {
  return requestApi('/auth/register', {
    method: 'POST',
    body: flattenAddress(userData),
  });
}

export function loginUser(credentials) {
  return requestApi('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function logoutUser(token) {
  return requestApi('/auth/logout', {
    method: 'POST',
    token,
  });
}

export function getCurrentUserProfile(token) {
  return requestApi('/auth/me', {
    method: 'GET',
    token,
  });
}

export function updateCurrentUserProfile(token, profileData) {
  return requestApi('/auth/me', {
    method: 'PUT',
    token,
    body: flattenAddress(profileData),
  });
}

// Admin only
export function getAllUsers(token) {
  return requestApi('/admin/users', {
    method: 'GET',
    token,
  });
}

// Admin only
export function deleteUserAccount(token, userId) {
  return requestApi(`/admin/users/${userId}`, {
    method: 'DELETE',
    token,
  });
}

// Admin only - dashboard numbers
export function getAdminStats(token) {
  return requestApi('/admin/stats', {
    method: 'GET',
    token,
  });
}
