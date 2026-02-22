import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (e) {
    console.log('Error getting token:', e);
  }
  return config;
});

// Auth API
export const authApi = {
  register: (email: string, password: string, username: string) =>
    api.post('/auth/register', { email, password, username }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
};

// Webtoons API
export const webtoonsApi = {
  getAll: (params?: { genre?: string; status?: string; search?: string }) =>
    api.get('/webtoons', { params }),
  getFeatured: () => api.get('/webtoons/featured'),
  getById: (id: string) => api.get(`/webtoons/${id}`),
  create: (data: any) => api.post('/webtoons', data),
};

// Episodes API
export const episodesApi = {
  getByWebtoon: (webtoonId: string) => api.get(`/webtoons/${webtoonId}/episodes`),
  getRecent: () => api.get('/episodes/recent'),
  getById: (id: string) => api.get(`/episodes/${id}`),
  create: (data: any) => api.post('/episodes', data),
};

// Genres API
export const genresApi = {
  getAll: () => api.get('/genres'),
};

// Schedule API
export const scheduleApi = {
  get: () => api.get('/schedule'),
};

// Subscription API
export const subscriptionApi = {
  getPlans: () => api.get('/subscriptions/plans'),
  subscribe: (plan: string) => api.post('/subscriptions/subscribe', { plan }),
};

// History API
export const historyApi = {
  save: (webtoonId: string, episodeId: string, page: number) =>
    api.post(`/history?webtoon_id=${webtoonId}&episode_id=${episodeId}&page=${page}`),
  get: () => api.get('/history'),
};

// Seed API
export const seedApi = {
  seed: () => api.post('/seed'),
};

export default api;
