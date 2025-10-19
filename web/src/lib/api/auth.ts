// File: web/src/lib/api/auth.ts
import { authorizedFetch } from '@/lib/api/client';  // Adjust to your actual path
import type { User } from '@/types/User';

export interface LoginResponse {
  token: string;
  user: User;
}

/**
 * Log in a user.
 * No auth token is required.
 */
export async function login(email: string, password: string): Promise<LoginResponse> {
  return authorizedFetch<LoginResponse>(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    false
  );
}

/**
 * Register a new user.
 * No auth token is required.
 */
export async function register(payload: {
  username: string;
  email: string;
  password: string;
  roles: string[];
  first_name?: string;
  last_name?: string;
  sex?: string;
  date_of_birth: string;          // <-- Added, required
  parentEmail?: string | null;    // <-- Added, optional/null unless under 13
}) {
  return authorizedFetch(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false
  );
}

/**
 * Reset a user's password.
 * Auth token is required if you want to restrict this to authenticated users,
 * but our backend allows unauthenticated resets as implemented.
 */
export async function resetPassword(email: string, newPassword: string) {
  return authorizedFetch('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, newPassword }),
  });
}

/**
 * Log out the current user by revoking their token.
 * Auth token is required.
 */
export async function logout() {
  return authorizedFetch('/auth/logout', {
    method: 'POST',
  });
}
