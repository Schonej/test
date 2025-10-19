// File: web/src/lib/api/matches.ts
import type { Match } from '@/types/Match';
import { authorizedFetch } from '@/lib/api/client';

export interface SeedResponse {
  matches: Match[];
  rankings?: Record<string, unknown>;
}

export interface GenerateResponse {
  created: number;
}

export interface SchedulePreview {
  [key: string]: unknown;
}

export interface CommitResponse {
  message: string;
  count: number;
}

/** ——————————————————————————————————————————
 * Match CRUD
 * —————————————————————————————————————————— */

/** GET /api/matches */
export async function getMatches(): Promise<Match[]> {
  return authorizedFetch<Match[]>('/matches', { method: 'GET' });
}

/** GET /api/matches/:id */
export async function getMatchById(id: number): Promise<Match> {
  return authorizedFetch<Match>(`/matches/${id}`, { method: 'GET' });
}

/** POST /api/matches */
export async function createMatch(data: Partial<Match>): Promise<Match> {
  return authorizedFetch<Match>('/matches', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/** PATCH /api/matches/:id */
export async function updateMatch(id: number, updates: Partial<Match>): Promise<Match> {
  return authorizedFetch<Match>(`/matches/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

/** DELETE /api/matches/:id */
export async function deleteMatch(id: number): Promise<void> {
  await authorizedFetch<void>(`/matches/${id}`, { method: 'DELETE' });
}

/** ——————————————————————————————————————————
 * Match actions
 * —————————————————————————————————————————— */

/** GET /api/matches/highlights */
export async function getHighlightMatches(): Promise<Match[]> {
  return authorizedFetch<Match[]>('/matches/highlights', { method: 'GET' });
}

/** GET /api/matches/my */
export async function getMyMatches(): Promise<Match[]> {
  return authorizedFetch<Match[]>('/matches/my', { method: 'GET' });
}

/** GET /api/matches/live */
export async function getLiveMatches(): Promise<Match[]> {
  return authorizedFetch<Match[]>('/matches/live', { method: 'GET' });
}

/** POST /api/matches/:id/start */
export async function updateMatchStartTime(id: number, newStartTime: string): Promise<Match> {
  return authorizedFetch<Match>(`/matches/${id}/start`, {
    method: 'POST',
    body: JSON.stringify({ newStartTime }),
  });
}

/** PATCH /api/matches/:id/score */
export async function scoreMatch(
  id: number,
  data: { redPoints: number; greenPoints: number }
): Promise<Match> {
  return authorizedFetch<Match>(`/matches/${id}/score`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

/** POST /api/matches/:id/complete */
export async function completeMatch(id: number): Promise<void> {
  await authorizedFetch<void>(`/matches/${id}/complete`, {
    method: 'POST',
  });
}

/** ——————————————————————————————————————————
 * Tournament-scoped match endpoints
 * —————————————————————————————————————————— */

/** POST /api/matches/tournaments/:id/seed */
export async function seedTournament(tourneyId: number): Promise<SeedResponse> {
  return authorizedFetch<SeedResponse>(`/matches/tournaments/${tourneyId}/seed`, {
    method: 'POST',
  });
}

/** POST /api/matches/tournaments/:id/matches/generate */
export async function generateTournamentMatches(
  tourneyId: number,
  strategy: string,
  seeding: string
): Promise<GenerateResponse> {
  return authorizedFetch<GenerateResponse>(
    `/matches/tournaments/${tourneyId}/matches/generate`,
    {
      method: 'POST',
      body: JSON.stringify({ strategy, seeding }),
    }
  );
}

/** GET /api/matches/tournaments/:id/schedule */
export async function getTournamentSchedule(tourneyId: number): Promise<SchedulePreview> {
  return authorizedFetch<SchedulePreview>(`/matches/tournaments/${tourneyId}/schedule`, {
    method: 'GET',
  });
}

/** POST /api/matches/tournaments/:id/schedule/commit */
export async function commitTournamentSchedule(tourneyId: number): Promise<CommitResponse> {
  return authorizedFetch<CommitResponse>(
    `/matches/tournaments/${tourneyId}/schedule/commit`,
    { method: 'POST' }
  );
}
