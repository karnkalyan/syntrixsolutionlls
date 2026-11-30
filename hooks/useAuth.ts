import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../services/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'CUSTOMER';
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  customerId?: string | null;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<AuthResult>;
  register: (data: RegisterInput) => Promise<AuthResult>;
  updateProfile: (data: Partial<User>) => Promise<AuthResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const token = getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await apiRequest<{ user: User }>('/auth/me');
        setUser(res.user);
        localStorage.setItem('authUser', JSON.stringify(res.user));
      } catch {
        setAuthToken(null);
        localStorage.removeItem('authUser');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      localStorage.setItem('authUser', JSON.stringify(res.user));
      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Invalid email or password.' };
    }
  };

  const register = async (data: RegisterInput): Promise<AuthResult> => {
    try {
      const res = await apiRequest<{ token: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setAuthToken(res.token);
      localStorage.setItem('authUser', JSON.stringify(res.user));
      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Registration failed.' };
    }
  };

  const updateProfile = async (data: Partial<User>): Promise<AuthResult> => {
    try {
      const res = await apiRequest<{ user: User }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      localStorage.setItem('authUser', JSON.stringify(res.user));
      setUser(res.user);
      return { success: true, user: res.user };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Profile update failed.' };
    }
  };

  const logout = () => {
    setAuthToken(null);
    localStorage.removeItem('authUser');
    setUser(null);
  };

  return React.createElement(
    AuthContext.Provider,
    { value: { user, loading, login, register, updateProfile, logout } },
    children
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
