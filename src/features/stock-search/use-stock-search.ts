import { useQuery } from "@tanstack/react-query";

import { stockApi } from "@/shared/api-client/stock-api";
import { useDebouncedValue } from "@/shared/hooks/use-debounced-value";

const SEARCH_DEBOUNCE_MS = 300;
/** The server caches a search for an hour, so the app can too. */
const SEARCH_STALE_MS = 60 * 60 * 1000;

/** Searches US stocks for the typed text, once the user pauses typing. */
export function useStockSearch(text: string) {
  // Same text in any case is one search here and one cache entry on the CDN.
  const typedQuery = text.trim().toLowerCase();
  const query = useDebouncedValue(typedQuery, SEARCH_DEBOUNCE_MS);

  const search = useQuery({
    queryKey: ["search", query],
    queryFn: ({ signal }) => stockApi.searchSymbols(query, signal),
    enabled: query.length > 0,
    staleTime: SEARCH_STALE_MS,
  });

  const isWaitingForPause = typedQuery !== query;

  return {
    /** The text the current results belong to. */
    query,
    hasQuery: typedQuery.length > 0,
    results: isWaitingForPause ? [] : (search.data?.results ?? []),
    isSearching:
      typedQuery.length > 0 && (isWaitingForPause || search.isLoading),
    hasError: !isWaitingForPause && search.isError,
    retry: search.refetch,
  };
}
