import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiFetch, setCrossOriginToken } from '../lib/api';
import type { AppRole, AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (payload: {
    email: string;
    fullName: string;
    phone?: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  hasStaffAccess: boolean;
  hasRole: (roles: AppRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser | null }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser; token?: string }>('/api/auth/login', {
      method: 'POST',
      bodyJson: { email, password },
    });
    setCrossOriginToken(data.token ?? null);
    setUser(data.user);
    return data.user;
  };

  const signup = async (payload: {
    email: string;
    fullName: string;
    phone?: string;
    password: string;
  }): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser; token?: string }>('/api/auth/signup', {
      method: 'POST',
      bodyJson: payload,
    });
    setCrossOriginToken(data.token ?? null);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setCrossOriginToken(null);
    setUser(null);
  };

  const hasRole = (roles: AppRole[]) =>
    Boolean(user?.roles.some((r) => roles.includes(r)));

  const hasStaffAccess = hasRole(['super_admin', 'admin', 'crm_staff', 'order_manager']);

  return (
    <AuthContext.Provider
      value={{ user, loading, refreshUser, login, signup, logout, hasStaffAccess, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
