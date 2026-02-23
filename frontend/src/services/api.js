import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach JWT
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor - handle 401 & token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const refreshToken = localStorage.getItem('refreshToken');
                if (refreshToken) {
                    const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
                    localStorage.setItem('accessToken', res.data.accessToken);
                    localStorage.setItem('refreshToken', res.data.refreshToken);
                    originalRequest.headers.Authorization = `Bearer ${res.data.accessToken}`;
                    return api(originalRequest);
                }
            } catch {
                localStorage.clear();
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// Auth
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

// Family
export const familyAPI = {
    create: (data) => api.post('/family/create', data),
    invite: (data) => api.post('/family/invite', data),
    get: (id) => api.get(`/family/${id}`),
    getMyFamilies: () => api.get('/family/my-families'),
    changeRole: (familyId, data) => api.put(`/family/${familyId}/role`, data),
    removeMember: (familyId, userId) => api.delete(`/family/${familyId}/member/${userId}`),
};

// Documents
export const docAPI = {
    upload: (formData) => api.post('/doc/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    }),
    get: (id) => api.get(`/doc/${id}`),
    getByFamily: (familyId, page = 0, size = 20) =>
        api.get(`/doc/family/${familyId}?page=${page}&size=${size}`),
    getByCategory: (type, familyId, page = 0) =>
        api.get(`/doc/category/${type}?familyId=${familyId}&page=${page}`),
    download: (id) => api.get(`/doc/${id}/download`, { responseType: 'blob' }),
    delete: (id) => api.delete(`/doc/${id}`),
};

// Audit
export const auditAPI = {
    getLogs: (familyId, page = 0) => api.get(`/audit/logs?familyId=${familyId}&page=${page}`),
    getUserLogs: (page = 0) => api.get(`/audit/logs/user?page=${page}`),
};

// Emergency
export const emergencyAPI = {
    configure: (data) => api.post('/emergency/configure', data),
    getConfig: (familyId) => api.get(`/emergency/config/${familyId}`),
    checkin: () => api.post('/emergency/checkin'),
    approve: (data) => api.post('/emergency/approve', data),
    trigger: () => api.post('/emergency/trigger'),
};

export default api;
