// File: /stores/useWrestlerStore.ts
import { create } from 'zustand';
import { Wrestler } from '@/types';
import { getWrestlerInformation } from '@/lib/api/wrestler';

interface WrestlerStore {
  wrestler: Wrestler | null;
  loading: boolean;
  setWrestler: (w: Wrestler | null) => void;
  clearWrestler: () => void;
  fetchWrestlerByUserId: (id: number) => Promise<void>;
}

interface WrestlerStore {
    wrestler: Wrestler | null;
    loading: boolean;
    setLoading: (value: boolean) => void;
    setWrestler: (wrestler: Wrestler | null) => void;
    clearWrestler: () => void;
    fetchWrestlerByUserId: (id: number) => Promise<void>;
}

export const useWrestlerStore = create<WrestlerStore>((set, get) => ({
    wrestler: null,
    loading: false,
    setLoading: (value: boolean) => set({ loading: value }),

    setWrestler: (wrestler: Wrestler | null) => set({ wrestler }),

    clearWrestler: () => set({ wrestler: null }),

    fetchWrestlerByUserId: async (id: number) => {
        const existing = get().wrestler;
        if (existing?.id === id) return; // prevent refetch if already loaded

        set({ loading: true });
        try {
            const wrestler = await getWrestlerInformation(id);
            set({ wrestler });
        } catch (err) {
            console.error('Failed to fetch wrestler by userId:', err);
            set({ wrestler: null });
        } finally {
            set({ loading: false });
        }
    },
}));
