// lib/api/wrestler.ts
import { authorizedFetch } from './client';
import { Wrestler } from '@/types/Wrestler';

/**
 * Get full wrestler profile — for logged-in Coaches, Admins, or the wrestler themself.
 * Auth required.
 */
export async function getWrestlerInformation(wrestlerId: number) {
  return authorizedFetch<Wrestler>(`/wrestlers/profile/${wrestlerId}`);
}

/**
 * Get public-facing profile — no auth required.
 */
export async function getPublicWrestlerInformation(wrestlerId: number) {
  return authorizedFetch<Wrestler>(`/wrestlers/public/${wrestlerId}`);
}

/**
 * Get all public wrestler profiles (e.g., for browsing/search).
 */
export async function getAllWrestlers() {
  return authorizedFetch<Wrestler[]>('/wrestlers');
}
