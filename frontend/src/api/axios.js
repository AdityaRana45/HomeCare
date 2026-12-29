import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach Sanctum token and allow FormData uploads to set multipart boundary automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('homecare_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED' || String(error.message || '').toLowerCase().includes('timeout')) {
      error.message = 'Request timed out (15s). Please check your server/connection and try again.';
    }
    return Promise.reject(error);
  }
);

export default api;
