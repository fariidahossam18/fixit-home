import { requestApi } from './apiClient';

export function getTechnicians(filters = {}, token = '') {
  return requestApi('/technicians', {
    method: 'GET',
    params: filters,
    token,
  });
}

export function getTechnicianById(technicianId, token = '') {
  return requestApi(`/technicians/${technicianId}`, {
    method: 'GET',
    token,
  });
}

export function getMyTechnicianProfile(token) {
  return requestApi('/technicians/me', {
    method: 'GET',
    token,
  });
}

export function saveMyTechnicianProfile(token, profileData, existingId = '') {
  if (existingId) {
    return requestApi(`/technicians/${existingId}`, {
      method: 'PATCH',
      token,
      body: profileData,
    });
  }
  return requestApi('/technicians', {
    method: 'POST',
    token,
    body: profileData,
  });
}

export function updateTechnicianAdminStatus(token, technicianId, updates) {
  return requestApi(`/technicians/${technicianId}`, {
    method: 'PATCH',
    token,
    body: updates,
  });
}

export function deleteTechnicianProfile(token, technicianId) {
  return requestApi(`/technicians/${technicianId}`, {
    method: 'DELETE',
    token,
  });
}