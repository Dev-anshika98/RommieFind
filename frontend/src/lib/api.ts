import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach access token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor: handle 401 and refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const res = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = res.data.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch {
        // Clear auth and redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/auth/login';
      }
    }

    return Promise.reject(error);
  }
);

// ─── Auth ───────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; email: string; password: string; phone?: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
  me: () => api.get('/auth/me'),
  refresh: (refreshToken: string) =>
    api.post('/auth/refresh', { refreshToken }),
};

// ─── Users ──────────────────────────────────────────────
export const usersApi = {
  getMe: () => api.get('/users/me'),
  updateMe: (data: any) => api.put('/users/me', data),
  updateProfile: (data: any) => api.put('/users/profile', data),
  getUser: (id: string) => api.get(`/users/${id}`),
  getSavedListings: () => api.get('/users/saved/listings'),
};

// ─── Listings ───────────────────────────────────────────
export const listingsApi = {
  getAll: (params?: Record<string, any>) => api.get('/listings', { params }),
  getOne: (id: string) => api.get(`/listings/${id}`),
  create: (data: any) => api.post('/listings', data),
  update: (id: string, data: any) => api.put(`/listings/${id}`, data),
  delete: (id: string) => api.delete(`/listings/${id}`),
  save: (id: string) => api.post(`/listings/${id}/save`),
  getMine: () => api.get('/listings/user/mine'),
};

// ─── Messages ───────────────────────────────────────────
export const messagesApi = {
  getConversations: () => api.get('/messages/conversations'),
  getMessages: (conversationId: string, params?: any) =>
    api.get(`/messages/${conversationId}`, { params }),
  send: (data: { receiverId: string; content: string; listingId?: string }) =>
    api.post('/messages', data),
  getUnreadCount: () => api.get('/messages/unread/count'),
};

// ─── AI ─────────────────────────────────────────────────
export const aiApi = {
  matchUser: (targetUserId: string) =>
    api.post('/ai/match', { targetUserId }),
  getMyMatches: () => api.get('/ai/my-matches'),
  chat: (messages: Array<{ role: string; content: string }>) =>
    api.post('/ai/chat', { messages }),
  generateListing: (data: any) => api.post('/ai/generate-listing', data),
  safetyCheck: (data: { type: string; listingId?: string; userId?: string }) =>
    api.post('/ai/safety-check', data),
  getListingMatches: (listingId: string) =>
    api.get(`/ai/listing/${listingId}/matches`),
};

export default api;
