// web/src/lib/api/bracket.ts
import { authorizedFetch } from '@/lib/api';
import type { Match, Tournament } from '@/types';

export interface BracketData {
  tournament: Tournament;
  matches: Match[];
  rankings: Record<string, unknown>;
}

export async function getBracketByTournamentId(
  tournamentId: number
): Promise<BracketData> {
  return authorizedFetch<BracketData>(`/brackets/${tournamentId}`);
}

/** ⬇️ Extend to carry optional advanced knobs */
export type BracketType = 'single_elim' | 'double_elim' | 'round_robin' | 'pool';
export interface GenerateBracketsOpts {
  division?: string;
  weight_class?: string;

  // Optional advanced settings (backend will safely ignore if not supported)
  bracketType?: BracketType;
  poolSize?: number;
  includePlacementMatches?: boolean;
  includeConsolationMatches?: boolean;
  trueSecond?: boolean;
  manualSeedOrder?: number[]; // array of userIds by seed order
}

export interface GenerateBracketsResponse {
  matches: Match[];
  rankings: Record<string, unknown>;
}

export async function generateBrackets(
  tournamentId: number,
  opts: GenerateBracketsOpts = {}
): Promise<GenerateBracketsResponse> {
  return authorizedFetch<GenerateBracketsResponse>(
    `/brackets/${tournamentId}/generate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opts),
    }
  );
}

export async function getWrestlerBracketMatches(
  tournamentId: number,
  wrestlerId: number
): Promise<Match[]> {
  const response = await authorizedFetch<{ matches: Match[] }>(
    `/brackets/${tournamentId}/wrestlers/${wrestlerId}/matches`
  );
  return response.matches;
}

/** ⬇️ Allow a couple more fields your backend accepts */
export type UpdateBracketMatchData = Partial<
  Pick<
    Match,
    | 'scoreCompetitor1'
    | 'scoreCompetitor2'
    | 'status'
    | 'winnerId'
    | 'matNumber'
    | 'scheduled_at'
    | 'round'
  >
>;

export async function updateBracketMatch(
  tournamentId: number,
  matchId: number,
  data: UpdateBracketMatchData
): Promise<Match> {
  return authorizedFetch<Match>(
    `/brackets/${tournamentId}/matches/${matchId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }
  );
}
