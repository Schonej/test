// web/src/stores/useTournamentStore.ts
import { create } from 'zustand';
import { Tournament } from '@/types/Tournament';
import { getTournaments, getTournamentByIdPublic } from '@/lib/api/tournament/tournaments';

interface TournamentStore {
  tournament: Tournament | null;
  tournamentList: Tournament[];
  loading: boolean;
  setTournament: (t: Tournament | null) => void;
  setTournamentList: (list: Tournament[]) => void;
  clearTournament: () => void;
  clearTournamentList: () => void;
  getTournamentById: (id: number) => Tournament | undefined;
  fetchTournamentList: () => Promise<void>;
  fetchTournamentById: (id: number) => Promise<void>;
}

export const useTournamentStore = create<TournamentStore>((set, get) => ({
  tournament: null,
  tournamentList: [],
  loading: false,

  setTournament: (t) => set({ tournament: t }),
  setTournamentList: (list) => set({ tournamentList: list }),

  clearTournament: () => set({ tournament: null }),
  clearTournamentList: () => set({ tournamentList: [] }),

  getTournamentById: (id) => get().tournamentList.find(t => t.id === id),

  fetchTournamentList: async () => {
    set({ loading: true });
    try {
      const data = await getTournaments();
      set({ tournamentList: data });
    } catch (err) {
      console.error('Failed to fetch tournament list:', err);
    } finally {
      set({ loading: false });
    }
  },

  fetchTournamentById: async (id: number) => {
    const cached = get().tournamentList.find(t => t.id === id);
    if (cached) {
      set({ tournament: cached });
      return;
    }

    set({ loading: true });
    try {
      const tournament = await getTournamentByIdPublic(id);
      set({ tournament });
    } catch (err) {
      console.error('Failed to fetch tournament by ID:', err);
      set({ tournament: null });
    } finally {
      set({ loading: false });
    }
  },
}));
