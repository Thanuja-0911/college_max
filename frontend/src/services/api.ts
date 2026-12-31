import axios from 'axios';

export const API = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach JWT token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('collegemax_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle authentication expiration
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear token if expired
      const hadToken = localStorage.getItem('collegemax_token');
      if (hadToken && !window.location.pathname.includes('/login')) {
        localStorage.removeItem('collegemax_token');
        localStorage.removeItem('collegemax_user');
        window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error);
  }
);
