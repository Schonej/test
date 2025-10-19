// web/src/lib/api/tournament/tournaments.ts
import type { 
  Tournament, 
  Match, 
  Wrestler } from '@/types';
import { 
  authorizedFetch } from '@/lib/api/client';

export async function getTournaments(): Promise<Tournament[]> {
  return authorizedFetch('/tournaments', {}, false);
}

export async function getTournamentById(id: number): Promise<Tournament> {
  return authorizedFetch(`/tournaments/${id}`);
}
export async function getTournamentByIdPublic(id: number): Promise<Tournament> {
  return authorizedFetch(`/tournaments/${id}`, {}, false);
}

export async function getTournamentMatches(id: number): Promise<Match[]> {
  return authorizedFetch(`/tournaments/${id}/matches`);
}

export async function getTournamentWrestlers(id: number): Promise<Wrestler[]> {
  return authorizedFetch(`/tournaments/${id}/wrestlers`);
}

export async function regenerateMatches(id: number): Promise<Match[]> {
  return authorizedFetch(`/tournaments/${id}/regenerate-matches`, {
    method: 'POST',
  });
}

export async function createTournament(tournamentData: Partial<Tournament>): Promise<Tournament> {
  return authorizedFetch('/tournaments', {
    method: 'POST',
    body: JSON.stringify(tournamentData),
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function updateTournament(id: number, data: Partial<Tournament>): Promise<Tournament> {
  return authorizedFetch(`/tournaments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function registerWrestlers(tournamentId: number, wrestlerIds: number[]): Promise<void> {
  await authorizedFetch(`/tournaments/${tournamentId}/register-wrestlers`, {
    method: 'POST',
    body: JSON.stringify({ userIds: wrestlerIds }),
    headers: { 'Content-Type': 'application/json' },
  });
}


export async function weighInWrestler(tournamentId: number, twId: number, weight: number): Promise<void> {
  await authorizedFetch(`/tournaments/${tournamentId}/wrestlers/${twId}/weigh-in`, {
    method: 'PUT',
    body: JSON.stringify({ weight }),
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function deleteTournament(id: number): Promise<void> {
  await authorizedFetch(`/tournaments/${id}`, {
    method: 'DELETE',
  });
}

export async function getMyTournaments(): Promise<Tournament[]> {
  return authorizedFetch('/tournaments/my-tournaments');
}

