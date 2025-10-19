// File: web/src/lib/store/useTokenStore.ts

import { create } from 'zustand';
import { Token } from '@/types/Token';

interface TokenState {
  /** The current authenticated token (or null if logged out) */
  token: Token | null;
  /** Set a new token and persist to localStorage */
  setToken: (token: Token) => void;
  /** Clear the token from state and localStorage */
  clearToken: () => void;
}

export const useTokenStore = create<TokenState>((set) => ({
  token: (() => {
    try {
      const raw = localStorage.getItem('token');
      return raw ? (JSON.parse(raw) as Token) : null;
    } catch {
      return null;
    }
  })(),

  setToken: (token) => {
    localStorage.setItem('token', JSON.stringify(token));
    set({ token });
  },

  clearToken: () => {
    localStorage.removeItem('token');
    set({ token: null });
  },
}));
