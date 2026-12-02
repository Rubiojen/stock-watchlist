/**
 * The user's watchlist: which stocks to show, in which order.
 * Global state, saved on the device. Prices are NOT kept here; they are
 * server data and belong to TanStack Query (see `use-watchlist-quotes`).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  MAX_SYMBOLS_PER_REQUEST,
  tickerSchema,
} from "@/shared/contract/stock-api";

export const MAX_WATCHLIST_SIZE = MAX_SYMBOLS_PER_REQUEST;

const watchlistItemSchema = z.object({
  symbol: tickerSchema,
  name: z.string(),
});
export type WatchlistItem = z.infer<typeof watchlistItemSchema>;

const savedStateSchema = z.object({
  items: z.array(watchlistItemSchema).max(MAX_WATCHLIST_SIZE),
});

export const DEFAULT_WATCHLIST: WatchlistItem[] = [
  { symbol: "AAPL", name: "Apple" },
  { symbol: "MSFT", name: "Microsoft" },
  { symbol: "NVDA", name: "NVIDIA" },
  { symbol: "TEVA", name: "Teva Pharmaceutical" },
  { symbol: "CHKP", name: "Check Point Software" },
];

type AddResult = "added" | "duplicate" | "full";

type WatchlistState = {
  /** False until the saved list has been read from the device. */
  isHydrated: boolean;
  items: WatchlistItem[];
  addItem: (item: WatchlistItem) => AddResult;
  removeItem: (symbol: string) => void;
};

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      isHydrated: false,
      items: DEFAULT_WATCHLIST,

      addItem(item) {
        const { items } = get();
        if (items.some((existing) => existing.symbol === item.symbol)) {
          return "duplicate";
        }
        if (items.length >= MAX_WATCHLIST_SIZE) return "full";
        set({ items: [...items, item] });
        return "added";
      },

      removeItem(symbol) {
        set({ items: get().items.filter((item) => item.symbol !== symbol) });
      },
    }),
    {
      name: "watchlist",
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ items: state.items }),
      // Saved data is external input: use it only when it has the right shape.
      merge(saved, current) {
        const parsed = savedStateSchema.safeParse(saved);
        return parsed.success ? { ...current, ...parsed.data } : current;
      },
      // Runs when reading ends, also when it fails: unreadable saved data
      // must not keep the app waiting. The current list is used instead.
      onRehydrateStorage: () => () =>
        useWatchlistStore.setState({ isHydrated: true }),
    },
  ),
);
