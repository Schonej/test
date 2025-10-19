// File: web/src/lib/api/users.ts
import { authorizedFetch } from '@/lib/api';

export async function getUserProfile() {
  return authorizedFetch('/users/profile');
}

export async function updateUserProfile(updates: Record<string, unknown>) {
  return authorizedFetch('/users/profile', {
    method: 'PATCH',
    body: JSON.stringify(updates),
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function getMyWrestlers() {
  return authorizedFetch('/users/my-wrestlers');
}
