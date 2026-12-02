/**
 * The contract between our API (`/api/*`, Vercel Functions) and the app.
 * Both sides import these schemas, so request rules and response shapes
 * have one source of truth. Keep this file free of `@/` imports: the
 * server code in `/api` imports it with a relative path.
 */
import { z } from "zod";

/** US tickers: a letter first, then letters, digits, `.` or `-` (e.g. BRK.B). */
export const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;
/**
 * Finnhub's free plan allows 60 calls a minute and has no batch quote.
 * 12 symbols x 4 refreshes a minute = 48 calls, which leaves room for search.
 */
export const MAX_SYMBOLS_PER_REQUEST = 12;
export const MAX_SEARCH_QUERY_LENGTH = 50;

export const tickerSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(TICKER_PATTERN, "Invalid ticker symbol");

const quoteSchema = z.object({
  symbol: z.string(),
  price: z.number(),
  change: z.number(),
  changePercent: z.number(),
  previousClose: z.number(),
});
export type Quote = z.infer<typeof quoteSchema>;

const unavailableReasonSchema = z.enum(["not_found", "upstream_error"]);
export type UnavailableReason = z.infer<typeof unavailableReasonSchema>;

/** GET /api/quotes?symbols=AAPL,MSFT */
export const quotesResponseSchema = z.object({
  quotes: z.array(quoteSchema),
  unavailable: z.array(
    z.object({ symbol: z.string(), reason: unavailableReasonSchema }),
  ),
});
export type QuotesResponse = z.infer<typeof quotesResponseSchema>;

const searchResultSchema = z.object({
  symbol: z.string(),
  name: z.string(),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

/** GET /api/search?q=apple */
export const searchResponseSchema = z.object({
  results: z.array(searchResultSchema),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;

const apiErrorCodeSchema = z.enum([
  "invalid_request",
  "rate_limited",
  "upstream_error",
  "server_misconfigured",
]);
export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export const apiErrorResponseSchema = z.object({
  error: z.object({ code: apiErrorCodeSchema, message: z.string() }),
});
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
