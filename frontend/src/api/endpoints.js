import api from './client.js';

function cleanParams(params = {}) {
  const out = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== null && value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  me: (signal) => api.get('/auth/me', { signal }),
};

export const featureRequestsApi = {
  create: (payload) => api.post('/feature-requests', payload),
  list: (params, signal) => api.get('/feature-requests', { params: cleanParams(params), signal }),
  listPublic: (params, signal) => api.get('/feature-requests/public', { params: cleanParams(params), signal }),
  get: (id, signal) => api.get(`/feature-requests/${encodeURIComponent(id)}`, { signal }),
  update: (id, payload) => api.put(`/feature-requests/${encodeURIComponent(id)}`, payload),
  updateStatus: (id, payload) => api.patch(`/feature-requests/${encodeURIComponent(id)}/status`, payload),
  updateVisibility: (id, payload) => api.patch(`/feature-requests/${encodeURIComponent(id)}/visibility`, payload),
  manage: (id, payload) => api.patch(`/feature-requests/${encodeURIComponent(id)}/manage`, payload),
  remove: (id) => api.delete(`/feature-requests/${encodeURIComponent(id)}`),
};

export const usersApi = {
  list: (signal) => api.get('/users', { signal }),
  get: (id, signal) => api.get(`/users/${encodeURIComponent(id)}`, { signal }),
  setActive: (id, active) => api.patch(`/users/${encodeURIComponent(id)}/active`, { active }),
};
