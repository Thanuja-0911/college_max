import { API } from './api.js';
import { User } from '../types/index.js';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role?: string;
  department?: string;
  degree?: string;
  year?: number;
  skills?: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const authService = {
  async register(data: RegisterPayload): Promise<AuthResponse> {
    const res = await API.post('/auth/register', data);
    return res.data.data;
  },

  async login(data: LoginPayload): Promise<AuthResponse> {
    const res = await API.post('/auth/login', data);
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await API.get('/auth/me');
    return res.data.data;
  },

  async logout(): Promise<void> {
    await API.post('/auth/logout');
  },
};
