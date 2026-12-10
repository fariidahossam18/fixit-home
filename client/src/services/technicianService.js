import { requestApi } from './apiClient';

// Sort names used by the filters -> sort names the API understands
const SORT_MAP = {
  rating_desc: 'rating',
  fee_asc: 'feeAsc',
  fee_desc: 'feeDesc',
  exp_desc: 'experience',
  newest: 'newest',
};

// Public directory: GET /api/technicians (only verified + active technicians)
// Admin list (includeInactive): GET /api/admin/technicians (all technicians)
export function getTechnicians(filters = {}, token = '') {
  if (filters.includeInactive === 'true') {
    return requestApi('/admin/technicians', {
      method: 'GET',
      token,
      params: { verified: filters.verified },
    });
  }

  const { search, category, area, minRating, maxFee, page, limit } = filters;
  return requestApi('/technicians', {
    method: 'GET',
    token,
    params: {
      search,
      category,
      area,
      minRating,
      maxFee,
      page,
      limit: limit || 50,
      sort: SORT_MAP[filters.sort] || filters.sort,
    },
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

// First time: POST /api/technicians   -   after that: PUT /api/technicians/me
export function saveMyTechnicianProfile(token, profileData, existingId = '') {
  if (existingId) {
    return requestApi('/technicians/me', {
      method: 'PUT',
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

// Admin: { isVerified: true/false } or { isActive: true/false }
export function updateTechnicianAdminStatus(token, technicianId, updates) {
  if (updates.isVerified !== undefined) {
    return requestApi(`/admin/technicians/${technicianId}/verify`, {
      method: 'PATCH',
      token,
      body: { isVerified: updates.isVerified },
    });
  }
  return requestApi(`/admin/technicians/${technicianId}/active`, {
    method: 'PATCH',
    token,
    body: { isActive: updates.isActive },
  });
}
