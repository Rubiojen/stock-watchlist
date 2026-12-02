/**
 * Request handling for `/api/quotes` and `/api/search`, kept apart from the
 * route files so tests can pass a fake Finnhub client.
 */
import { z } from "zod";

import {
  MAX_SEARCH_QUERY_LENGTH,
  MAX_SYMBOLS_PER_REQUEST,
  tickerSchema,
  type QuotesResponse,
  type SearchResponse,
} from "../../src/shared/contract/stock-api";
import { FinnhubError, type FinnhubClient } from "./finnhub";
import { errorResponse, jsonResponse } from "./http";

/** Same as the app's refresh interval: one Finnhub call per symbol per window. */
export const QUOTES_CDN_SECONDS = 15;
/** Symbol lists change rarely. */
export const SEARCH_CDN_SECONDS = 60 * 60;

const symbolsParamSchema = z
  .string()
  .transform((value) => value.split(",").filter((part) => part.trim() !== ""))
  .pipe(
    z
      .array(tickerSchema)
      .min(1, "Give at least one symbol")
      .max(
        MAX_SYMBOLS_PER_REQUEST,
        `Give at most ${MAX_SYMBOLS_PER_REQUEST} symbols`,
      ),
  )
  .transform((symbols) => [...new Set(symbols)]);

const searchQuerySchema = z
  .string()
  .trim()
  .min(1, "Search text is empty")
  .max(MAX_SEARCH_QUERY_LENGTH, "Search text is too long");

function missingKeyResponse() {
  return errorResponse(
    500,
    "server_misconfigured",
    "FINNHUB_API_KEY is not set on the server",
  );
}

function finnhubFailureResponse(error: unknown) {
  if (error instanceof FinnhubError && error.kind === "rate_limited") {
    return errorResponse(
      503,
      "rate_limited",
      "Price provider is busy, try again shortly",
    );
  }
  return errorResponse(502, "upstream_error", "Price provider is unavailable");
}

export async function handleQuotesRequest(
  request: Request,
  client: FinnhubClient | null,
): Promise<Response> {
  const parsed = symbolsParamSchema.safeParse(
    new URL(request.url).searchParams.get("symbols") ?? "",
  );
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      parsed.error.issues[0]?.message ?? "Invalid symbols",
    );
  }
  if (!client) return missingKeyResponse();

  const symbols = parsed.data;
  const results = await Promise.allSettled(
    symbols.map((symbol) => client.getQuote(symbol)),
  );

  const body: QuotesResponse = { quotes: [], unavailable: [] };
  const failures: unknown[] = [];
  results.forEach((result, index) => {
    const symbol = symbols[index];
    if (result.status === "rejected") {
      failures.push(result.reason);
      body.unavailable.push({ symbol, reason: "upstream_error" });
    } else if (result.value === null) {
      body.unavailable.push({ symbol, reason: "not_found" });
    } else {
      body.quotes.push(result.value);
    }
  });

  // Nothing came back at all: report the provider failure, do not cache it.
  if (failures.length === symbols.length) {
    return finnhubFailureResponse(failures[0]);
  }
  return jsonResponse(body, { cdnSeconds: QUOTES_CDN_SECONDS });
}

export async function handleSearchRequest(
  request: Request,
  client: FinnhubClient | null,
): Promise<Response> {
  const parsed = searchQuerySchema.safeParse(
    new URL(request.url).searchParams.get("q") ?? "",
  );
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_request",
      parsed.error.issues[0]?.message ?? "Invalid search text",
    );
  }
  if (!client) return missingKeyResponse();

  try {
    const body: SearchResponse = {
      results: await client.searchSymbols(parsed.data),
    };
    return jsonResponse(body, { cdnSeconds: SEARCH_CDN_SECONDS });
  } catch (error) {
    return finnhubFailureResponse(error);
  }
}
