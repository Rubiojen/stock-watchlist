import type {
  ApiErrorCode,
  ApiErrorResponse,
} from "../../src/shared/contract/stock-api";

/**
 * Vercel's CDN keeps a successful response for `cdnSeconds`, so many viewers
 * share one Finnhub call. Browsers always ask the CDN again (`max-age=0`).
 */
export function jsonResponse(
  body: unknown,
  { status = 200, cdnSeconds }: { status?: number; cdnSeconds?: number } = {},
): Response {
  const cacheControl =
    cdnSeconds && status === 200
      ? `public, max-age=0, s-maxage=${cdnSeconds}, stale-while-revalidate=${cdnSeconds}`
      : "no-store";
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": cacheControl,
      // Public, read-only data with no cookies. This lets a local web build
      // (http://localhost:8081) call the deployed API.
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
): Response {
  const body: ApiErrorResponse = { error: { code, message } };
  return jsonResponse(body, { status });
}
