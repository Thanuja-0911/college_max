import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types/index.js';
import { authService, LoginPayload, RegisterPayload } from '../services/authService.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (data: LoginPayload) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('collegemax_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshProfile = async () => {
    try {
      if (localStorage.getItem('collegemax_token')) {
        const userData = await authService.getMe();
        setUser(userData);
        localStorage.setItem('collegemax_user', JSON.stringify(userData));
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to refresh profile:', err);
      setUser(null);
      localStorage.removeItem('collegemax_token');
      localStorage.removeItem('collegemax_user');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (data: LoginPayload) => {
    const res = await authService.login(data);
    localStorage.setItem('collegemax_token', res.token);
    localStorage.setItem('collegemax_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (data: RegisterPayload) => {
    const res = await authService.register(data);
    localStorage.setItem('collegemax_token', res.token);
    localStorage.setItem('collegemax_user', JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {}
    localStorage.removeItem('collegemax_token');
    localStorage.removeItem('collegemax_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
