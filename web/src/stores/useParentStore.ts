// File: web/src/stores/useParentStore.ts
import { create } from 'zustand';
import type { Tournament } from '@/types/Tournament';
import type { Payment } from '@/types/Payment';
import type { Subscription } from '@/types/Subscription';
import type { ChildWithTournaments } from '@/lib/api/parents';
import {
  getParentChildren,
  getChildRegistrations,
  getChildPayments,
  getChildSubscriptions,
} from '@/lib/api/parents';

interface ParentStore {
  children: ChildWithTournaments[] | null;
  registrations: Record<number, Tournament[]>;
  payments: Record<number, Payment[]>;
  subscriptions: Record<number, Subscription[]>;
  loading: boolean;
  error: string | null;

  fetchChildren: (parentId: number) => Promise<void>;
  fetchRegistrations: (parentId: number, childId: number) => Promise<void>;
  fetchPayments: (parentId: number, childId: number) => Promise<void>;
  fetchSubscriptions: (parentId: number, childId: number) => Promise<void>;
  clearAll: () => void;
}

export const useParentStore = create<ParentStore>((set) => ({
  children: null,
  registrations: {},
  payments: {},
  subscriptions: {},
  loading: false,
  error: null,

  fetchChildren: async (parentId) => {
    set({ loading: true, error: null });
    try {
      const data = await getParentChildren(parentId);
      set({ children: data });
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ loading: false });
    }
  },

  fetchRegistrations: async (parentId, childId) => {
    set({ loading: true, error: null });
    try {
      const regs = await getChildRegistrations(parentId, childId);
      set((s) => ({ registrations: { ...s.registrations, [childId]: regs } }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ loading: false });
    }
  },

  fetchPayments: async (parentId, childId) => {
    set({ loading: true, error: null });
    try {
      const pays = await getChildPayments(parentId, childId);
      set((s) => ({ payments: { ...s.payments, [childId]: pays } }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ loading: false });
    }
  },

  fetchSubscriptions: async (parentId, childId) => {
    set({ loading: true, error: null });
    try {
      const subs = await getChildSubscriptions(parentId, childId);
      set((s) => ({ subscriptions: { ...s.subscriptions, [childId]: subs } }));
    } catch (err: unknown) {
      set({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      set({ loading: false });
    }
  },

  clearAll: () => {
    set({
      children: null,
      registrations: {},
      payments: {},
      subscriptions: {},
      loading: false,
      error: null,
    });
  },
}));
