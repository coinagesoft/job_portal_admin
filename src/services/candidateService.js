import { apiRequest } from './api';

export const candidateService = {
  // GET /api/admin/candidates
  getCandidates: async (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append('Search', params.search);
    if (params.status) query.append('Status', params.status);
    if (params.page) query.append('Page', params.page);
    if (params.pageSize) query.append('PageSize', params.pageSize);
    
    const queryString = query.toString();
    const endpoint = `/api/admin/candidates${queryString ? `?${queryString}` : ''}`;
    
    return await apiRequest(endpoint, {
      method: 'GET',
    });
  },

  // GET /api/admin/candidates/{id}
  getCandidateById: async (id) => {
    return await apiRequest(`/api/admin/candidates/${id}`, {
      method: 'GET',
    });
  },

  // ── Admin profile editing (api/admin/candidates/{id}/profile/...) ──
  getFullProfile: async (id) =>
    await apiRequest(`/api/admin/candidates/${id}/profile`, { method: 'GET' }),

  updatePersonalInfo: async (id, body) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/personal-info`, {
      method: 'PUT', body: JSON.stringify(body),
    }),

  uploadPhoto: async (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return await apiRequest(`/api/admin/candidates/${id}/profile/photo`, { method: 'POST', body: fd });
  },

  deletePhoto: async (id) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/photo`, { method: 'DELETE' }),

  updateItiInfo: async (id, body) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/iti-info`, {
      method: 'PUT', body: JSON.stringify(body),
    }),

  updateDisability: async (id, body) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/disability`, {
      method: 'PUT', body: JSON.stringify(body),
    }),

  // section: 'work-experience' | 'education' | 'skills' | 'languages'
  addSectionItem: async (id, section, body) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/${section}`, {
      method: 'POST', body: JSON.stringify(body),
    }),

  updateSectionItem: async (id, section, itemId, body) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/${section}/${itemId}`, {
      method: 'PUT', body: JSON.stringify(body),
    }),

  deleteSectionItem: async (id, section, itemId) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/${section}/${itemId}`, { method: 'DELETE' }),

  uploadResume: async (id, file) => {
    const fd = new FormData();
    fd.append('resume', file);
    return await apiRequest(`/api/admin/candidates/${id}/profile/resume`, { method: 'POST', body: fd });
  },

  deleteResume: async (id) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/resume`, { method: 'DELETE' }),

  uploadDocument: async (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return await apiRequest(`/api/admin/candidates/${id}/profile/documents`, { method: 'POST', body: fd });
  },

  deleteDocument: async (id, documentId) =>
    await apiRequest(`/api/admin/candidates/${id}/profile/documents/${documentId}`, { method: 'DELETE' }),

  // PATCH /api/admin/candidates/{id}/account-status
  updateAccountStatus: async (id, accountStatus, reason = '') => {
    return await apiRequest(`/api/admin/candidates/${id}/account-status`, {
      method: 'PATCH',
      body: JSON.stringify({ accountStatus, reason }),
    });
  }
};