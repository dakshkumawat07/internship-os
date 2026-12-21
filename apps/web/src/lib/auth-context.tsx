import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { StudentProfileDto, UserDto } from '@internship-os/shared-types';
import { api, clearTokens, getStoredTokens, storeTokens } from './api';

interface AuthContextValue {
  user: UserDto | null;
  profile: StudentProfileDto | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<StudentProfileDto>;
  loginWithGoogle: (credential: string) => Promise<StudentProfileDto>;
  signup: (email: string, password: string, fullName?: string) => Promise<StudentProfileDto>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setProfile: (profile: StudentProfileDto) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [profile, setProfile] = useState<StudentProfileDto | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const { accessToken, refreshToken } = getStoredTokens();
    if (!accessToken && !refreshToken) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.me();
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      clearTokens();
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.login({ email, password });
    storeTokens(data.tokens);
    setUser(data.user);
    setProfile(data.profile);
    return data.profile;
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const data = await api.loginWithGoogle(credential);
    storeTokens(data.tokens);
    setUser(data.user);
    setProfile(data.profile);
    return data.profile;
  }, []);

  const signup = useCallback(async (email: string, password: string, fullName?: string) => {
    const data = await api.signup({ email, password, fullName });
    storeTokens(data.tokens);
    setUser(data.user);
    setProfile(data.profile);
    return data.profile;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore network errors during logout
    }
    clearTokens();
    setUser(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, login, loginWithGoogle, signup, logout, refreshProfile, setProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
