import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8000/api' : '/api'),
  timeout: 60000,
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
  async (error) => {
    const config = error.config;
    const isGet = (config?.method || '').toLowerCase() === 'get';
    if (!error.response && isGet && config && !config._retried) {
      config._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 2500));
      return api(config);
    }

    if (error.code === 'ECONNABORTED' || String(error.message || '').toLowerCase().includes('timeout')) {
      error.message = 'Request timed out (60s). Server may still be waking up—please try again.';
    } else if (!error.response) {
      error.message = 'Server is waking up (free hosting takes ~30-50s after idle). Please wait a moment and try again.';
    }
    return Promise.reject(error);
  }
);

export default api;
