/** @jest-environment node */
import { describe, expect, it, jest } from "@jest/globals";

import { FinnhubError, type FinnhubClient } from "./finnhub";
import { withQuoteCache } from "./quote-cache";

const quote = (symbol: string, price: number) => ({
  symbol,
  price,
  change: 0,
  changePercent: 0,
  previousClose: price,
});

function setup() {
  let time = 0;
  let price = 100;
  const getQuote = jest.fn<FinnhubClient["getQuote"]>(async (symbol) =>
    quote(symbol, price++),
  );
  const client = withQuoteCache(
    { getQuote, searchSymbols: async () => [] },
    15_000,
    () => time,
  );
  return {
    client,
    getQuote,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe("withQuoteCache", () => {
  it("asks the provider once per symbol inside the window", async () => {
    const { client, getQuote, advance } = setup();

    const [first, second] = await Promise.all([
      client.getQuote("AAPL"),
      client.getQuote("AAPL"),
    ]);
    advance(14_999);
    const third = await client.getQuote("AAPL");
    await client.getQuote("TEVA");

    expect(first).toEqual(second);
    expect(third).toEqual(first);
    expect(getQuote).toHaveBeenCalledTimes(2); // AAPL once, TEVA once
  });

  it("asks again after the window", async () => {
    const { client, getQuote, advance } = setup();

    const first = await client.getQuote("AAPL");
    advance(15_000);
    const second = await client.getQuote("AAPL");

    expect(second?.price).toBe((first?.price ?? 0) + 1);
    expect(getQuote).toHaveBeenCalledTimes(2);
  });

  it("does not remember a failure", async () => {
    const getQuote = jest
      .fn<FinnhubClient["getQuote"]>()
      .mockRejectedValueOnce(new FinnhubError("rate_limited", "busy"))
      .mockResolvedValueOnce(quote("AAPL", 100));
    const client = withQuoteCache(
      { getQuote, searchSymbols: async () => [] },
      15_000,
    );

    await expect(client.getQuote("AAPL")).rejects.toMatchObject({
      kind: "rate_limited",
    });
    await expect(client.getQuote("AAPL")).resolves.toEqual(quote("AAPL", 100));
  });
});
