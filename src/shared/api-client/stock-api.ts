/**
 * The only place in the app that knows how to reach our API.
 * Every response is checked against the shared contract before use.
 */
import type { z } from "zod";

import {
  apiErrorResponseSchema,
  quotesResponseSchema,
  searchResponseSchema,
  type ApiErrorCode,
  type QuotesResponse,
  type SearchResponse,
} from "@/shared/contract/stock-api";

import { resolveApiBaseUrl } from "./api-base-url";

/** A request that takes longer than this fails instead of hanging. */
const REQUEST_TIMEOUT_MS = 10_000;

export type StockApiErrorCode = ApiErrorCode | "network" | "invalid_response";

export class StockApiError extends Error {
  constructor(
    readonly code: StockApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "StockApiError";
  }
}

async function getJson<T>(
  path: string,
  params: Record<string, string>,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  const query = new URLSearchParams(params).toString();
  const url = `${resolveApiBaseUrl()}${path}?${query}`;

  // One controller for both reasons to stop: the caller cancelled, or the
  // request took too long.
  const controller = new AbortController();
  const cancel = () => controller.abort();
  const timeout = setTimeout(cancel, REQUEST_TIMEOUT_MS);
  signal?.addEventListener("abort", cancel);

  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (cause) {
    // A cancelled request is not a failure; let the caller see the abort.
    if (signal?.aborted) throw cause;
    throw new StockApiError("network", "Could not reach the server");
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new StockApiError("invalid_response", "Server sent invalid JSON");
  }

  if (!response.ok) {
    const parsedError = apiErrorResponseSchema.safeParse(body);
    throw parsedError.success
      ? new StockApiError(
          parsedError.data.error.code,
          parsedError.data.error.message,
        )
      : new StockApiError(
          "invalid_response",
          `Server error ${response.status}`,
        );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new StockApiError("invalid_response", "Unexpected server response");
  }
  return parsed.data;
}

export const stockApi = {
  getQuotes(symbols: string[], signal?: AbortSignal): Promise<QuotesResponse> {
    return getJson(
      "/api/quotes",
      { symbols: symbols.join(",") },
      quotesResponseSchema,
      signal,
    );
  },

  searchSymbols(query: string, signal?: AbortSignal): Promise<SearchResponse> {
    return getJson("/api/search", { q: query }, searchResponseSchema, signal);
  },
};
