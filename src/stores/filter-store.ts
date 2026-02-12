"use client";

import { create } from "zustand";

interface FilterState {
  dateRange: { from: Date | null; to: Date | null };
  accountId: string | null;
  symbol: string | null;
  session: string | null;
  setDateRange: (from: Date | null, to: Date | null) => void;
  setAccountId: (id: string | null) => void;
  setSymbol: (symbol: string | null) => void;
  setSession: (session: string | null) => void;
  resetFilters: () => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  dateRange: { from: null, to: null },
  accountId: null,
  symbol: null,
  session: null,
  setDateRange: (from, to) => set({ dateRange: { from, to } }),
  setAccountId: (id) => set({ accountId: id }),
  setSymbol: (symbol) => set({ symbol }),
  setSession: (session) => set({ session }),
  resetFilters: () =>
    set({
      dateRange: { from: null, to: null },
      accountId: null,
      symbol: null,
      session: null,
    }),
}));
