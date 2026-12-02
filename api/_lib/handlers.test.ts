/** @jest-environment node */
import { describe, expect, it, jest } from "@jest/globals";

import { FinnhubError, type FinnhubClient } from "./finnhub";
import { handleQuotesRequest, handleSearchRequest } from "./handlers";

const quote = (symbol: string) => ({
  symbol,
  price: 10,
  change: 1,
  changePercent: 11.11,
  previousClose: 9,
});

function fakeClient(overrides: Partial<FinnhubClient> = {}): FinnhubClient {
  return {
    getQuote: jest.fn(async (symbol: string) => quote(symbol)),
    searchSymbols: jest.fn(async () => []),
    ...overrides,
  };
}

const quotesRequest = (query: string) =>
  new Request(`https://example.test/api/quotes${query}`);

describe("handleQuotesRequest", () => {
  it.each([
    ["no symbols", ""],
    ["an empty list", "?symbols=,"],
    ["an invalid ticker", "?symbols=AAPL,<script>"],
    [
      "too many symbols",
      `?symbols=${Array.from({ length: 13 }, (_, i) => `S${i}`).join(",")}`,
    ],
  ])("returns 400 for %s", async (_name, query) => {
    const client = fakeClient();
    const response = await handleQuotesRequest(quotesRequest(query), client);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_request");
    expect(client.getQuote).not.toHaveBeenCalled();
  });

  it("returns quotes in request order, normalised and de-duplicated, with a CDN cache", async () => {
    const response = await handleQuotesRequest(
      quotesRequest("?symbols=msft,AAPL,MSFT"),
      fakeClient(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=15");
    expect(await response.json()).toEqual({
      quotes: [quote("MSFT"), quote("AAPL")],
      unavailable: [],
    });
  });

  it("keeps good quotes when some symbols are unknown or fail", async () => {
    const client = fakeClient({
      getQuote: jest.fn(async (symbol: string) => {
        if (symbol === "NOPE") return null;
        if (symbol === "FAIL") throw new FinnhubError("upstream", "boom");
        return quote(symbol);
      }),
    });

    const response = await handleQuotesRequest(
      quotesRequest("?symbols=AAPL,NOPE,FAIL"),
      client,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      quotes: [quote("AAPL")],
      unavailable: [
        { symbol: "NOPE", reason: "not_found" },
        { symbol: "FAIL", reason: "upstream_error" },
      ],
    });
  });

  it.each([
    ["rate_limited", 503],
    ["upstream", 502],
  ] as const)(
    "returns an uncached error when every symbol fails with %s",
    async (kind, status) => {
      const client = fakeClient({
        getQuote: jest.fn(async () => {
          throw new FinnhubError(kind, "fail");
        }),
      });

      const response = await handleQuotesRequest(
        quotesRequest("?symbols=AAPL,MSFT"),
        client,
      );

      expect(response.status).toBe(status);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    },
  );

  it("returns 500 when the server has no Finnhub key", async () => {
    const response = await handleQuotesRequest(
      quotesRequest("?symbols=AAPL"),
      null,
    );

    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe("server_misconfigured");
  });
});

describe("handleSearchRequest", () => {
  const searchRequest = (query: string) =>
    new Request(`https://example.test/api/search${query}`);

  it("returns 400 for empty search text", async () => {
    const response = await handleSearchRequest(
      searchRequest("?q=%20%20"),
      fakeClient(),
    );

    expect(response.status).toBe(400);
  });

  it("returns trimmed-query results with a long CDN cache", async () => {
    const searchSymbols = jest.fn<FinnhubClient["searchSymbols"]>(async () => [
      { symbol: "TEVA", name: "TEVA PHARMACEUTICAL" },
    ]);

    const response = await handleSearchRequest(
      searchRequest("?q=%20teva%20"),
      fakeClient({ searchSymbols }),
    );

    expect(searchSymbols).toHaveBeenCalledWith("teva");
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=3600");
    expect(await response.json()).toEqual({
      results: [{ symbol: "TEVA", name: "TEVA PHARMACEUTICAL" }],
    });
  });

  it("maps a provider failure to 502 without caching", async () => {
    const response = await handleSearchRequest(
      searchRequest("?q=apple"),
      fakeClient({
        searchSymbols: jest.fn(async () => {
          throw new FinnhubError("upstream", "down");
        }),
      }),
    );

    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});
