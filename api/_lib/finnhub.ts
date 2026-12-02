/**
 * Small Finnhub client used only on the server.
 * Files under `api/_lib` are not exposed as routes (the `_` prefix).
 * Docs: https://finnhub.io/docs/api/quote, https://finnhub.io/docs/api/symbol-search
 */
import { z } from "zod";

import {
  TICKER_PATTERN,
  type Quote,
  type SearchResult,
} from "../../src/shared/contract/stock-api";
import { withQuoteCache } from "./quote-cache";

const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_SEARCH_RESULTS = 10;

const finnhubQuoteSchema = z.object({
  c: z.number(), // current price
  d: z.number().nullable(), // change
  dp: z.number().nullable(), // percent change
  pc: z.number(), // previous close
});

const finnhubSearchSchema = z.object({
  result: z.array(
    z.object({
      description: z.string(),
      symbol: z.string(),
    }),
  ),
});

export type FinnhubErrorKind =
  "rate_limited" | "unauthorized" | "forbidden" | "upstream";

export class FinnhubError extends Error {
  constructor(
    readonly kind: FinnhubErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "FinnhubError";
  }
}

export type FinnhubClient = {
  /** Returns `null` when Finnhub does not know or cover the symbol. */
  getQuote(symbol: string): Promise<Quote | null>;
  searchSymbols(query: string): Promise<SearchResult[]>;
};

/** The part of `fetch` this client uses; tests pass a fake. */
export type FetchFn = (url: URL, init: RequestInit) => Promise<Response>;

type FinnhubClientOptions = {
  apiKey: string;
  fetchImpl?: FetchFn;
};

export function createFinnhubClient({
  apiKey,
  fetchImpl = fetch,
}: FinnhubClientOptions): FinnhubClient {
  async function getJson(path: string, params: Record<string, string>) {
    const url = new URL(`${FINNHUB_BASE_URL}${path}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    let response: Response;
    try {
      // The key goes in a header, so it never shows up in URLs or logs.
      response = await fetchImpl(url, {
        headers: { "X-Finnhub-Token": apiKey },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (cause) {
      throw new FinnhubError("upstream", `Finnhub request failed: ${cause}`);
    }

    if (response.status === 429) {
      throw new FinnhubError("rate_limited", "Finnhub rate limit reached");
    }
    if (response.status === 401) {
      throw new FinnhubError("unauthorized", "Finnhub rejected the API key");
    }
    // 403 means "this resource is not in your plan", e.g. a symbol the
    // free plan does not cover. A bad key gets 401 instead.
    if (response.status === 403) {
      throw new FinnhubError("forbidden", "Finnhub plan has no access");
    }
    if (!response.ok) {
      throw new FinnhubError("upstream", `Finnhub returned ${response.status}`);
    }

    try {
      return (await response.json()) as unknown;
    } catch {
      throw new FinnhubError("upstream", "Finnhub returned invalid JSON");
    }
  }

  return {
    async getQuote(symbol) {
      let data: unknown;
      try {
        data = await getJson("/quote", { symbol });
      } catch (error) {
        // Finnhub answers 403 for some unknown or non-US symbols.
        if (error instanceof FinnhubError && error.kind === "forbidden") {
          return null;
        }
        throw error;
      }

      const parsed = finnhubQuoteSchema.safeParse(data);
      if (!parsed.success) {
        throw new FinnhubError("upstream", "Unexpected Finnhub quote shape");
      }

      const { c, d, dp, pc } = parsed.data;
      // For other unknown symbols Finnhub answers 200 with zeros and nulls.
      if (d === null || dp === null || (c === 0 && pc === 0)) {
        return null;
      }
      return {
        symbol,
        price: c,
        change: d,
        changePercent: dp,
        previousClose: pc,
      };
    },

    async searchSymbols(query) {
      const parsed = finnhubSearchSchema.safeParse(
        await getJson("/search", { q: query, exchange: "US" }),
      );
      if (!parsed.success) {
        throw new FinnhubError("upstream", "Unexpected Finnhub search shape");
      }

      const seen = new Set<string>();
      const results: SearchResult[] = [];
      for (const item of parsed.data.result) {
        if (!TICKER_PATTERN.test(item.symbol) || seen.has(item.symbol)) {
          continue;
        }
        seen.add(item.symbol);
        results.push({
          symbol: item.symbol,
          name: tidyCompanyName(item.description),
        });
        if (results.length === MAX_SEARCH_RESULTS) break;
      }
      return results;
    },
  };
}

/** Finnhub sends most names in capitals: "APPLE INC" -> "Apple Inc". */
function tidyCompanyName(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

/** Same as the app's refresh interval and the CDN cache time. */
const QUOTE_CACHE_MS = 15_000;

let clientFromEnv: FinnhubClient | null = null;

/**
 * The client for this server instance, or `null` when the key is missing.
 * It is built once, so its quote cache is shared by all requests.
 */
export function finnhubClientFromEnv(): FinnhubClient | null {
  const apiKey = process.env.FINNHUB_API_KEY?.trim();
  if (!apiKey) return null;
  clientFromEnv ??= withQuoteCache(
    createFinnhubClient({ apiKey }),
    QUOTE_CACHE_MS,
  );
  return clientFromEnv;
}
