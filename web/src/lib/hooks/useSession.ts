// File: web/src/lib/hooks/useSession.ts
'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useTokenStore } from '@/stores/useTokenStore';
import { refreshAuthToken } from '@/lib/utils/socket';
import type { User } from '@/types/User';
import type { Role } from '@/stores/useAuthStore';

/**
 * Initialize session by persisting token and user
 * Also wires the token into the Socket.IO handshake immediately.
 */
export const setSession = (user: User, token: string) => {
  // Persist the JWT
  useTokenStore.getState().setToken({
    id: 0,
    userId: user.id,
    accessToken: token,
    refreshToken: '',
    expiresAt: '',
    createdAt: '',
    updatedAt: '',
  });

  // Persist user
  useAuthStore.getState().setUser(user);

  // --- NEW: set socket auth and reconnect
  refreshAuthToken(token);
};

/**
 * Clear session: remove token and user state
 * Also clears the socket auth so the server stops treating this client as authenticated.
 */
export const clearSession = () => {
  useTokenStore.getState().clearToken();
  useAuthStore.getState().logout();

  // --- NEW: clear socket auth + reconnect without token
  refreshAuthToken(undefined);
};

/**
 * Hook to access the current session.
 * Keeps socket auth in sync whenever the token changes.
 */
export function useSession() {
  const { user, isAuthenticated, hasRole, logout } = useAuthStore();
  const tokenObj = useTokenStore((state) => state.token);
  const token = tokenObj?.accessToken ?? null;

  // Role may be undefined for unauthenticated users
  type SessionRole = Role | 'Guest';
  const role: SessionRole = (user?.roles?.[0] as Role) ?? 'Guest';

  // --- NEW: react to token changes (login, refresh, logout)
  useEffect(() => {
    // If token is null/undefined, this clears the socket auth
    refreshAuthToken(token ?? undefined);
  }, [token]);

  return {
    user,
    token,
    isAuthenticated,
    role,
    hasRole,
    logout, // callers that use this will still trigger token change -> effect will clear socket auth
  };
}
