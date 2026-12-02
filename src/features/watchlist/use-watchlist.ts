/**
 * Everything the watchlist screen needs, in one hook: the saved list joined
 * with live prices. The screen only renders what this returns.
 */
import { useWatchlistQuotes } from "./use-watchlist-quotes";
import { buildWatchlistRows } from "./watchlist-rows";
import { useWatchlistStore } from "./watchlist-store";

export function useWatchlist() {
  const isHydrated = useWatchlistStore((state) => state.isHydrated);
  const items = useWatchlistStore((state) => state.items);
  const removeItem = useWatchlistStore((state) => state.removeItem);

  // Ask for prices only once the saved list is known.
  const quotes = useWatchlistQuotes(
    isHydrated ? items.map((item) => item.symbol) : [],
  );

  return {
    /** False while the saved list is still being read from the device. */
    isReady: isHydrated,
    rows: buildWatchlistRows(items, quotes.data, quotes.isError),
    /** Time of the last successful price update, or null before the first. */
    updatedAt: quotes.data ? quotes.dataUpdatedAt : null,
    /** True when the latest attempt to load prices failed. */
    hasLoadError: quotes.isError,
    refresh: quotes.refetch,
    removeItem,
  };
}
