/**
 * Remembers each symbol's quote for a short time inside one server instance.
 *
 * The CDN already caches whole answers, but two viewers with different lists
 * ask different URLs and would each cost a Finnhub call per symbol. With this
 * cache they share one call per symbol per window, which keeps the app inside
 * Finnhub's free limit (60 calls a minute). It is best effort: another server
 * instance has its own cache.
 */
import type { Quote } from "../../src/shared/contract/stock-api";
import type { FinnhubClient } from "./finnhub";

type Entry = { quote: Promise<Quote | null>; fetchedAt: number };

const MAX_ENTRIES = 500;

export function withQuoteCache(
  client: FinnhubClient,
  ttlMs: number,
  now: () => number = Date.now,
): FinnhubClient {
  const entries = new Map<string, Entry>();

  return {
    ...client,
    getQuote(symbol) {
      const cached = entries.get(symbol);
      if (cached && now() - cached.fetchedAt < ttlMs) return cached.quote;

      // Keep the promise, so requests that arrive together share one call.
      const quote = client.getQuote(symbol);
      entries.set(symbol, { quote, fetchedAt: now() });
      // A failure is not remembered: the next request tries again.
      quote.catch(() => {
        if (entries.get(symbol)?.quote === quote) entries.delete(symbol);
      });

      if (entries.size > MAX_ENTRIES) {
        for (const [key, entry] of entries) {
          if (now() - entry.fetchedAt >= ttlMs) entries.delete(key);
        }
      }
      return quote;
    },
  };
}
