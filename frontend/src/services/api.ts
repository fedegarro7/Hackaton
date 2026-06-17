import axios from 'axios';
import type { User } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
});

api.interceptors.request.use(config => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      clearToken();
      clearUser();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const getToken = () => localStorage.getItem('token');
export const setToken = (token: string) => localStorage.setItem('token', token);
export const clearToken = () => localStorage.removeItem('token');

export const getUser = (): User | null => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};
export const setUser = (user: User) => localStorage.setItem('user', JSON.stringify(user));
export const clearUser = () => localStorage.removeItem('user');

export interface AppUser { id: string; email: string; name: string; role: string; }

/** Returns all users — used for filter dropdowns. */
export async function fetchUsers(): Promise<AppUser[]> {
  const { data } = await api.get<AppUser[]>('/api/auth/users');
  return data;
}

export default api;
