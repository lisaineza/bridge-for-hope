import axios from 'axios';

const TOKEN_KEY = 'bfh.token';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true
});

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function storeToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Flattens the server's { error: { message, details } } envelope so components
// can render one string plus optional per-field messages.
export function readApiError(error) {
  const payload = error?.response?.data?.error;
  return {
    message: payload?.message ?? 'Could not reach the server. Check your connection.',
    details: payload?.details ?? null
  };
}
