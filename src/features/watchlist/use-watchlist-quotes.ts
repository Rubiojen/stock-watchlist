import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { stockApi } from "@/shared/api-client/stock-api";

/** Same as the server's cache time, so each refresh can bring new prices. */
export const QUOTES_REFRESH_MS = 15_000;

/**
 * Prices for the given symbols, refreshed automatically.
 * Refreshing pauses while the app or browser tab is in the background.
 */
export function useWatchlistQuotes(symbols: string[]) {
  // Sorted, so the same set of stocks is one cache entry here and on the CDN.
  const sortedSymbols = [...symbols].sort();

  return useQuery({
    queryKey: ["quotes", sortedSymbols],
    queryFn: ({ signal }) => stockApi.getQuotes(sortedSymbols, signal),
    enabled: sortedSymbols.length > 0,
    refetchInterval: QUOTES_REFRESH_MS,
    staleTime: QUOTES_REFRESH_MS,
    // Keep showing the current prices while a changed list loads.
    placeholderData: keepPreviousData,
  });
}
