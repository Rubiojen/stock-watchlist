import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { stockApi } from "./stock-api";

const validBody = {
  quotes: [
    {
      symbol: "AAPL",
      price: 1,
      change: 0,
      changePercent: 0,
      previousClose: 1,
    },
  ],
  unavailable: [],
};

function mockFetch(implementation: typeof fetch) {
  return jest.spyOn(globalThis, "fetch").mockImplementation(implementation);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("stockApi.getQuotes", () => {
  it("asks for the symbols and returns the checked answer", async () => {
    const fetchSpy = mockFetch(async () => Response.json(validBody));

    await expect(stockApi.getQuotes(["AAPL", "TEVA"])).resolves.toEqual(
      validBody,
    );
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      "/api/quotes?symbols=AAPL%2CTEVA",
    );
  });

  it("passes on the server's error code", async () => {
    mockFetch(async () =>
      Response.json(
        { error: { code: "rate_limited", message: "busy" } },
        { status: 503 },
      ),
    );

    await expect(stockApi.getQuotes(["AAPL"])).rejects.toMatchObject({
      code: "rate_limited",
    });
  });

  it("reports a network failure", async () => {
    mockFetch(async () => {
      throw new TypeError("Network request failed");
    });

    await expect(stockApi.getQuotes(["AAPL"])).rejects.toMatchObject({
      code: "network",
    });
  });

  it("gives up on an answer that stalls after its headers", async () => {
    jest.useFakeTimers();
    mockFetch(async (_input, init) => {
      const stalled = new Promise<never>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new Error("aborted")),
        );
      });
      return Object.assign(new Response(), { json: () => stalled });
    });

    const result = expect(stockApi.getQuotes(["AAPL"])).rejects.toMatchObject({
      code: "network",
    });
    await jest.advanceTimersByTimeAsync(10_000);
    await result;
    jest.useRealTimers();
  });

  it("rejects an answer with the wrong shape", async () => {
    mockFetch(async () => Response.json({ quotes: "nope" }));

    await expect(stockApi.getQuotes(["AAPL"])).rejects.toMatchObject({
      code: "invalid_response",
    });
  });
});

describe("stockApi.searchSymbols", () => {
  it("sends the search text and returns the checked results", async () => {
    const body = { results: [{ symbol: "TEVA", name: "Teva" }] };
    const fetchSpy = mockFetch(async () => Response.json(body));

    await expect(stockApi.searchSymbols("teva pharma")).resolves.toEqual(body);
    expect(String(fetchSpy.mock.calls[0][0])).toContain(
      "/api/search?q=teva+pharma",
    );
  });
});
