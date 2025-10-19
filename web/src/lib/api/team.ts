// File: web/src/lib/api/team.ts
import { authorizedFetch } from '@/lib/api';
import { Wrestler, Tournament } from '@/types';

export interface TeamOverview {
  id: number;
  name: string;
  city?: string;
  state?: string;
  wrestlers?: Wrestler[];
  tournaments?: Tournament[];
  created_at?: string;
  updated_at?: string;
}

export async function getTeamById(teamId: number): Promise<TeamOverview> {
  return authorizedFetch(`/teams/${teamId}`);
}

export async function getTeamRoster(teamId: number): Promise<Wrestler[]> {
  return authorizedFetch(`/teams/${teamId}/wrestlers`);
}

export async function getTeamTournaments(teamId: number): Promise<Tournament[]> {
  return authorizedFetch(`/teams/${teamId}/tournaments`);
}

export async function getCoachTeams(): Promise<TeamOverview[]> {
  return authorizedFetch('/teams/my-teams');
}
