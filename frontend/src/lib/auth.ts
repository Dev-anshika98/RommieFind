'use client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isVerified: boolean;
  profile?: {
    isComplete: boolean;
    preferredCity?: string;
    budgetMin?: number;
    budgetMax?: number;
  };
}

export const getUser = (): AuthUser | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const setUser = (user: AuthUser) => {
  localStorage.setItem('user', JSON.stringify(user));
};

export const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
};

export const setTokens = (accessToken: string, refreshToken: string) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
};

export const clearAuth = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

export const isLoggedIn = (): boolean => {
  return !!getAccessToken() && !!getUser();
};

export const getAvatarUrl = (user: { name: string; avatar?: string | null }): string => {
  if (user.avatar) return user.avatar;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0ea5e9&color=fff&size=128`;
};
