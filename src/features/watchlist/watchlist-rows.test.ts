import { describe, expect, it } from "@jest/globals";

import { buildWatchlistRows } from "./watchlist-rows";

const items = [
  { symbol: "TEVA", name: "Teva" },
  { symbol: "AAPL", name: "Apple" },
  { symbol: "NOPE", name: "Unknown" },
  { symbol: "NEW", name: "Just added" },
];

const aaplQuote = {
  symbol: "AAPL",
  price: 351.19,
  change: -2.81,
  changePercent: -0.79,
  previousClose: 354,
};

describe("buildWatchlistRows", () => {
  it("shows every stock as loading before the first answer", () => {
    const rows = buildWatchlistRows(items, undefined);

    expect(rows.map((row) => row.status)).toEqual([
      "loading",
      "loading",
      "loading",
      "loading",
    ]);
  });

  it("shows stocks without a price as unavailable when loading failed", () => {
    const rows = buildWatchlistRows(items.slice(0, 2), undefined, true);

    expect(rows.map((row) => row.status)).toEqual([
      "unavailable",
      "unavailable",
    ]);
  });

  it("keeps the user's order and joins quotes, unavailable and missing symbols", () => {
    const rows = buildWatchlistRows(items, {
      quotes: [aaplQuote],
      unavailable: [
        { symbol: "NOPE", reason: "not_found" },
        { symbol: "TEVA", reason: "upstream_error" },
      ],
    });

    expect(rows).toEqual([
      {
        symbol: "TEVA",
        name: "Teva",
        status: "unavailable",
        reason: "upstream_error",
      },
      { symbol: "AAPL", name: "Apple", status: "ready", quote: aaplQuote },
      {
        symbol: "NOPE",
        name: "Unknown",
        status: "unavailable",
        reason: "not_found",
      },
      { symbol: "NEW", name: "Just added", status: "loading" },
    ]);
  });
});
