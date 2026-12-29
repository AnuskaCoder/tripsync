/* eslint-disable react-hooks/exhaustive-deps, react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { authApi } from '@/services/authApi';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: true,
  });

  const setAuth = useCallback((user: User | null, accessToken: string | null) => {
    setState({
      user,
      accessToken,
      isAuthenticated: !!user && !!accessToken,
      isLoading: false,
    });
  }, []);

  const login = async (email: string, password: string) => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const response = await authApi.login(email, password);
      setAuth(response.user, response.accessToken);
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  };

  const register = async (data: { email: string; password: string; fullName: string }) => {
    setState(prev => ({ ...prev, isLoading: true }));
    try {
      const response = await authApi.register(data);
      setAuth(response.user, response.accessToken);
    } catch (error) {
      setState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      try {
        await authApi.logout(refreshToken);
      } catch {
        // Ignore logout errors
      }
    }
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('accessToken');
    setAuth(null, null);
  };

  const refreshAccessToken = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      setAuth(null, null);
      return;
    }
    try {
      const response = await authApi.refresh(refreshToken);
      setState(prev => ({ ...prev, accessToken: response.accessToken }));
    } catch {
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('accessToken');
      setAuth(null, null);
    }
  };

  const updateUser = async (data: Partial<User>) => {
    const response = await authApi.updateProfile(data);
    setState(prev => ({ ...prev, user: response }));
  };

  useEffect(() => {
    const initAuth = async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const response = await authApi.refresh(refreshToken);
          localStorage.setItem('refreshToken', response.refreshToken);
          setAuth(response.user, response.accessToken);
        } catch {
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('accessToken');
          setState(prev => ({ ...prev, isLoading: false }));
        }
      } else {
        setState(prev => ({ ...prev, isLoading: false }));
      }
    };
    initAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, refreshAccessToken, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}