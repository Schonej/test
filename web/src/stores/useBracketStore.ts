// web/src/stores/useBracketStore.ts
import { create } from 'zustand';
import type { Match } from '@/types';
import {
  getBracketByTournamentId,
  generateBrackets,
  getWrestlerBracketMatches,
} from '@/lib/api/bracket';
import type { GenerateBracketsOpts } from '@/lib/api/bracket';

interface BracketStore {
  matches: Match[];
  loading: boolean;
  activeDivision?: string;
  activeWeightClass?: string;
  bracketGenerated: boolean;
  lastGeneratedAt: string | null;
  bracketErrors: string[];

  setMatches: (matches: Match[]) => void;
  clearMatches: () => void;
  setActiveBracketGroup: (division: string, weight_class: string) => void;

  fetchBracket: (tournamentId: number) => Promise<void>;
  generateBracket: (tournamentId: number, opts?: GenerateBracketsOpts) => Promise<void>;
  fetchWrestlerMatches: (tournamentId: number, wrestlerId: number) => Promise<Match[]>;

  setBracketGenerated: (value: boolean) => void;
  setBracketErrors: (errors: string[]) => void;
}

export const useBracketStore = create<BracketStore>((set) => ({
  matches: [],
  loading: false,
  activeDivision: undefined,
  activeWeightClass: undefined,
  bracketGenerated: false,
  lastGeneratedAt: null,
  bracketErrors: [],

  setMatches: (matches) => set({ matches }),
  clearMatches: () => set({ matches: [] }),

  setActiveBracketGroup: (division, weight_class) =>
    set({ activeDivision: division, activeWeightClass: weight_class }),

  setBracketGenerated: (value) => set({ bracketGenerated: value }),
  setBracketErrors: (errors) => set({ bracketErrors: errors }),

  fetchBracket: async (tournamentId) => {
    set({ loading: true });
    try {
      const result = await getBracketByTournamentId(tournamentId);
      set({ matches: result.matches, bracketGenerated: result.matches.length > 0 });
    } catch (err) {
      console.error('Failed to fetch bracket:', err);
    } finally {
      set({ loading: false });
    }
  },

  // ⬇️ Accept and forward options
  generateBracket: async (tournamentId, opts) => {
    set({ loading: true });
    try {
      const result = await generateBrackets(tournamentId, opts ?? {});
      set({
        matches: result.matches,
        bracketGenerated: true,
        lastGeneratedAt: new Date().toISOString(),
        bracketErrors: [],
        // update scoping UI if present
        activeDivision: opts?.division ?? undefined,
        activeWeightClass: opts?.weight_class ?? undefined,
      });
    } catch (err) {
      console.error('Failed to generate bracket:', err);
      const message = String(err) || 'Unknown error';
      set({ bracketErrors: [message], bracketGenerated: false });
    } finally {
      set({ loading: false });
    }
  },

  fetchWrestlerMatches: async (tournamentId, wrestlerId) => {
    try {
      return await getWrestlerBracketMatches(tournamentId, wrestlerId);
    } catch (err) {
      console.error('Failed to fetch wrestler bracket matches:', err);
      return [];
    }
  },
}));
