// File: web/src/lib/api/coach.ts
import { authorizedFetch } from '@/lib/api/client';
import type { User } from '@/types/User';
import type { Wrestler } from '@/types/Wrestler';
import type { Tournament } from '@/types/Tournament';
import type { Notification } from '@/types/Notification';
import type { Team } from '@/types/Team';

export interface CoachOverview {
  id: number;
  full_name: string;
  email: string;
  roles: string[];
  affiliatedTeams?: Team[];
  tournamentCount?: number;
}

export interface CoachTournamentGroups {
  past: Tournament[];
  upcoming: Tournament[];
  suggested: Tournament[];
}

/**
 * GET /api/coaches/overview
 */
export async function getCoachOverview(): Promise<CoachOverview> {
  return authorizedFetch<CoachOverview>('/coaches/overview');
}

/**
 * GET /api/coaches/my-wrestlers
 */
export async function getCoachWrestlers(): Promise<Wrestler[]> {
  return authorizedFetch<Wrestler[]>('/coaches/my-wrestlers');
}

/**
 * GET /api/coaches/my-tournaments
 */
export async function getCoachTournaments(): Promise<CoachTournamentGroups> {
  return authorizedFetch<CoachTournamentGroups>('/coaches/my-tournaments');
}

/**
 * PUT /api/coaches
 */
export async function updateCoachProfile(data: {
  email?: string;
  full_name?: string;
  phone_number?: string;
}): Promise<User> {
  return authorizedFetch<User>('/coaches', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * POST /api/coaches/my-wrestlers
 */
export async function addMyWrestler(wrestlerId: number): Promise<Wrestler> {
  return authorizedFetch<Wrestler>('/coaches/my-wrestlers', {
    method: 'POST',
    body: JSON.stringify({ wrestlerId }),
  });
}

/**
 * DELETE /api/coaches/my-wrestlers/:wrestlerId
 */
export async function removeMyWrestler(wrestlerId: number): Promise<Wrestler> {
  return authorizedFetch<Wrestler>(`/coaches/my-wrestlers/${wrestlerId}`, {
    method: 'DELETE',
  });
}

/**
 * POST /api/coaches/:id/roles
 */
export async function assignCoachRole(
  coachId: number,
  role: string
): Promise<{ message: string }> {
  return authorizedFetch<{ message: string }>(
    `/coaches/${coachId}/roles`,
    {
      method: 'POST',
      body: JSON.stringify({ role }),
    }
  );
}

/**
 * GET /api/coaches/notifications
 */
export async function getCoachNotifications(): Promise<Notification[]> {
  return authorizedFetch<Notification[]>('/coaches/notifications');
}
