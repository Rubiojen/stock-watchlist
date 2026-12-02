import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { screen, userEvent } from "@testing-library/react-native";

import { stockApi, StockApiError } from "@/shared/api-client/stock-api";
import { renderWithProviders } from "@/test-support/render-with-providers";

import { WatchlistScreen } from "./watchlist-screen";
import { useWatchlistStore } from "./watchlist-store";

const quotes = {
  quotes: [
    {
      symbol: "AAPL",
      price: 351.19,
      change: -2.81,
      changePercent: -0.79,
      previousClose: 354,
    },
    {
      symbol: "TEVA",
      price: 39.31,
      change: 0.58,
      changePercent: 1.5,
      previousClose: 38.73,
    },
  ],
  unavailable: [],
};

beforeEach(() => {
  useWatchlistStore.setState({
    items: [
      { symbol: "AAPL", name: "Apple" },
      { symbol: "TEVA", name: "Teva Pharmaceutical" },
    ],
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("WatchlistScreen", () => {
  it("shows each stock with its last price and change, and removes one", async () => {
    jest.spyOn(stockApi, "getQuotes").mockResolvedValue(quotes);
    const user = userEvent.setup();

    await renderWithProviders(<WatchlistScreen />);

    expect(await screen.findByText("$351.19")).toBeTruthy();
    expect(screen.getByText("AAPL")).toBeTruthy();
    expect(screen.getByLabelText("Down −0.79%")).toBeTruthy();
    expect(screen.getByText("$39.31")).toBeTruthy();
    expect(screen.getByLabelText("Up +1.50%")).toBeTruthy();
    expect(screen.getByText(/^Updated \d\d:\d\d:\d\d/)).toBeTruthy();

    await user.press(screen.getByLabelText("Remove AAPL from watchlist"));

    expect(screen.queryByText("AAPL")).toBeNull();
    expect(screen.getByText("TEVA")).toBeTruthy();
  });

  it("says so when prices cannot be loaded, and keeps the list", async () => {
    jest
      .spyOn(stockApi, "getQuotes")
      .mockRejectedValue(new StockApiError("network", "offline"));

    await renderWithProviders(<WatchlistScreen />);

    expect(await screen.findByText("Could not load prices.")).toBeTruthy();
    expect(screen.getByText("Try again")).toBeTruthy();
    expect(screen.getByText("AAPL")).toBeTruthy();
    expect(screen.getAllByText("No price available")).toHaveLength(2);
  });
});
