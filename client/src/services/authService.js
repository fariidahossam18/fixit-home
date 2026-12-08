import { requestApi } from './apiClient';

export function registerUser(userData) {
  return requestApi('/auth/register', {
    method: 'POST',
    body: userData,
  });
}

export function loginUser(credentials) {
  return requestApi('/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function getCurrentUserProfile(token) {
  return requestApi('/users/me', {
    method: 'GET',
    token,
  });
}

export function updateCurrentUserProfile(token, profileData) {
  return requestApi('/users/me', {
    method: 'PATCH',
    token,
    body: profileData,
  });
}

export function getAllUsers(token) {
  return requestApi('/users', {
    method: 'GET',
    token,
  });
}

export function deleteUserAccount(token, userId) {
  return requestApi(`/users/${userId}`, {
    method: 'DELETE',
    token,
  });
}