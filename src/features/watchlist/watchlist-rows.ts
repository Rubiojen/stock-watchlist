/**
 * Pure mapping from "what the user watches" + "what the server answered"
 * to the rows the screen shows. No React, no IO.
 */
import type {
  Quote,
  QuotesResponse,
  UnavailableReason,
} from "@/shared/contract/stock-api";

import type { WatchlistItem } from "./watchlist-store";

export type WatchlistRow = WatchlistItem &
  (
    | { status: "loading" }
    | { status: "ready"; quote: Quote }
    | { status: "unavailable"; reason: UnavailableReason }
  );

export function buildWatchlistRows(
  items: WatchlistItem[],
  response: QuotesResponse | undefined,
  hasLoadError = false,
): WatchlistRow[] {
  const quotes = new Map(
    response?.quotes.map((quote) => [quote.symbol, quote]),
  );
  const unavailable = new Map(
    response?.unavailable.map((entry) => [entry.symbol, entry.reason]),
  );

  return items.map((item): WatchlistRow => {
    const quote = quotes.get(item.symbol);
    if (quote) return { ...item, status: "ready", quote };

    const reason = unavailable.get(item.symbol);
    if (reason) return { ...item, status: "unavailable", reason };

    // Not in the answer: still loading (for example a stock added a moment
    // ago), unless the last attempt to load prices failed.
    return hasLoadError
      ? { ...item, status: "unavailable", reason: "upstream_error" }
      : { ...item, status: "loading" };
  });
}
