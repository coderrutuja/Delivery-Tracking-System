import { create } from 'zustand';
import api from '../lib/api';

export const useAuth = create((set, get) => ({
  token: localStorage.getItem('auth_token') || null,
  admin: JSON.parse(localStorage.getItem('auth_admin') || 'null'),
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_admin', JSON.stringify(data.admin));
      set({ token: data.token, admin: data.admin, loading: false });
      return true;
    } catch (e) {
      set({ error: e.response?.data?.message || 'Login failed', loading: false });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('auth_admin', JSON.stringify(data.admin));
      set({ token: data.token, admin: data.admin, loading: false });
      return true;
    } catch (e) {
      set({ error: e.response?.data?.message || 'Registration failed', loading: false });
      return false;
    }
  },

  fetchMe: async () => {
    try {
      const { data } = await api.get('/auth/me');
      set({ admin: data.admin });
    } catch (e) {
      set({ token: null, admin: null });
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_admin');
    }
  },

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_admin');
    set({ token: null, admin: null });
  },
}));
