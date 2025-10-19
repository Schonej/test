// File: web/src/stores/useAuthStore.ts

import { create } from 'zustand';
import * as authApi from '@/lib/api/auth';
import type { User } from '@/types/User';
import { useTokenStore } from '@/stores/useTokenStore';
import type { Token } from '@/types/Token';

/**
 * All possible user roles.
 */
export type Role =
  | 'Admin'
  | 'Coach'
  | 'Parent'
  | 'Wrestler'
  | 'Staff'
  | 'Volunteer'
  | 'SuperAdmin'
  | 'Referee';

/**
 * Registration payload — matches backend API and RegisterPage.
 */
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  roles: string[];
  first_name?: string;
  last_name?: string;
  sex?: string;
  date_of_birth: string;
  parentEmail?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;

  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
  logout: () => void;
  hasRole: (role: Role) => boolean;
  getPrimaryRole: () => Role | 'Guest';
}

/**
 * Extracts a user-facing error message from an unknown error object.
 */
function getErrorMessage(err: unknown): string {
  if (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    typeof (err as { response?: unknown }).response === 'object'
  ) {
    const response = (err as { response?: unknown }).response;
    if (
      response &&
      typeof response === 'object' &&
      'data' in response &&
      typeof (response as { data?: unknown }).data === 'object'
    ) {
      const data = (response as { data?: unknown }).data;
      if (data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string') {
        return (data as { error: string }).error;
      }
    }
  }
  if (typeof err === 'object' && err !== null && 'error' in err && typeof (err as { error?: unknown }).error === 'string') {
    return (err as { error: string }).error;
  }
  if (typeof err === 'object' && err !== null && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message;
  }
  return 'Unknown error';
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,

  setUser: (user) => {
    if (typeof window !== 'undefined') {
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      } else {
        localStorage.removeItem('user');
      }
    }
    set({ user, isAuthenticated: Boolean(user) });
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = (await authApi.login(email, password)) as { token: string; user: User };
      const tokenObj: Token = {
        id: 0,
        userId: user.id,
        accessToken: token,
        refreshToken: '',
        expiresAt: '',
        createdAt: '',
        updatedAt: '',
      };
      useTokenStore.getState().setToken(tokenObj);
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(user));
      }
      set({ user, isAuthenticated: true });
    } catch (err: unknown) {
      set({ error: getErrorMessage(err) });
    } finally {
      set({ loading: false });
    }
  },

  register: async (data) => {
    set({ loading: true, error: null });
    try {
      await authApi.register(data);
      // If you want to auto-login after register, you can do it here.
    } catch (err: unknown) {
      set({ error: getErrorMessage(err) });
    } finally {
      set({ loading: false });
    }
  },

  resetPassword: async (email, newPassword) => {
    set({ loading: true, error: null });
    try {
      await authApi.resetPassword(email, newPassword);
    } catch (err: unknown) {
      set({ error: getErrorMessage(err) });
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    useTokenStore.getState().clearToken();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('user');
    }
    set({ user: null, isAuthenticated: false });
  },

  hasRole: (role) => {
    const user = get().user;
    return Boolean(user && user.roles.includes(role));
  },

  getPrimaryRole: () => {
    const user = get().user;
    if (!user) return 'Guest';
    const priority: Role[] = [
      'SuperAdmin',
      'Admin',
      'Coach',
      'Parent',
      'Wrestler',
      'Staff',
      'Volunteer',
      'Referee',
    ];
    const found = user.roles.find((r) => priority.includes(r as Role));
    return (found as Role) || 'Guest';
  },
}));
