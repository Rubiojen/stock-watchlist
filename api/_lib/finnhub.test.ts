/** @jest-environment node */
import { describe, expect, it, jest } from "@jest/globals";

import { createFinnhubClient, FinnhubError, type FetchFn } from "./finnhub";

function fakeFetch(status: number, body: unknown) {
  return jest.fn<FetchFn>(async () => Response.json(body, { status }));
}

describe("createFinnhubClient", () => {
  it("maps a Finnhub quote and sends the key only in a header", async () => {
    const fetchImpl = fakeFetch(200, { c: 101.5, d: 1.5, dp: 1.5, pc: 100 });
    const client = createFinnhubClient({ apiKey: "secret", fetchImpl });

    await expect(client.getQuote("AAPL")).resolves.toEqual({
      symbol: "AAPL",
      price: 101.5,
      change: 1.5,
      changePercent: 1.5,
      previousClose: 100,
    });

    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toBe("https://finnhub.io/api/v1/quote?symbol=AAPL");
    expect(String(url)).not.toContain("secret");
    expect(init?.headers).toEqual({ "X-Finnhub-Token": "secret" });
  });

  it("returns null for a symbol Finnhub does not know", async () => {
    const client = createFinnhubClient({
      apiKey: "k",
      fetchImpl: fakeFetch(200, { c: 0, d: null, dp: null, pc: 0 }),
    });

    await expect(client.getQuote("NOPE")).resolves.toBeNull();
  });

  it.each([
    [429, "rate_limited"],
    [401, "unauthorized"],
    [500, "upstream"],
  ])("turns HTTP %i into a %s error", async (status, kind) => {
    const client = createFinnhubClient({
      apiKey: "k",
      fetchImpl: fakeFetch(status, {}),
    });

    await expect(client.getQuote("AAPL")).rejects.toMatchObject({ kind });
  });

  it("rejects an unexpected quote shape instead of guessing", async () => {
    const client = createFinnhubClient({
      apiKey: "k",
      fetchImpl: fakeFetch(200, { price: "1" }),
    });

    await expect(client.getQuote("AAPL")).rejects.toBeInstanceOf(FinnhubError);
  });

  it("searches US symbols, skipping invalid and duplicate tickers", async () => {
    const fetchImpl = fakeFetch(200, {
      count: 4,
      result: [
        {
          description: "APPLE INC",
          symbol: "AAPL",
          displaySymbol: "AAPL",
          type: "Common Stock",
        },
        {
          description: "APPLE INC",
          symbol: "AAPL",
          displaySymbol: "AAPL",
          type: "Common Stock",
        },
        {
          description: "APPLE (MX)",
          symbol: "AAPL*.MX",
          displaySymbol: "AAPL*.MX",
          type: "Common Stock",
        },
        {
          description: "APPLE HOSPITALITY",
          symbol: "APLE",
          displaySymbol: "APLE",
          type: "REIT",
        },
      ],
    });
    const client = createFinnhubClient({ apiKey: "k", fetchImpl });

    await expect(client.searchSymbols("apple")).resolves.toEqual([
      { symbol: "AAPL", name: "APPLE INC" },
      { symbol: "APLE", name: "APPLE HOSPITALITY" },
    ]);
    expect(String(fetchImpl.mock.calls[0][0])).toBe(
      "https://finnhub.io/api/v1/search?q=apple&exchange=US",
    );
  });
});
