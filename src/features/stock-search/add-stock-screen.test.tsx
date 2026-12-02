import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { screen, userEvent } from "@testing-library/react-native";

import { useWatchlistStore } from "@/features/watchlist/watchlist-store";
import { stockApi } from "@/shared/api-client/stock-api";
import { renderWithProviders } from "@/test-support/render-with-providers";

import { AddStockScreen } from "./add-stock-screen";

const mockBack = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({
    canGoBack: () => true,
    back: mockBack,
    replace: jest.fn(),
  }),
}));

beforeEach(() => {
  mockBack.mockClear();
  useWatchlistStore.setState({ items: [{ symbol: "AAPL", name: "Apple" }] });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("AddStockScreen", () => {
  it("finds stocks for the typed text and adds the chosen one", async () => {
    const search = jest.spyOn(stockApi, "searchSymbols").mockResolvedValue({
      results: [
        { symbol: "NICE", name: "Nice Ltd" },
        { symbol: "AAPL", name: "Apple Inc" },
      ],
    });
    const user = userEvent.setup();

    await renderWithProviders(<AddStockScreen />);
    await user.type(screen.getByLabelText("Search stocks"), "Nice");

    const addNice = await screen.findByLabelText("Add NICE, Nice Ltd");
    expect(search).toHaveBeenLastCalledWith("nice", expect.anything());
    expect(
      screen.getByLabelText("AAPL, Apple Inc, already in your watchlist"),
    ).toBeTruthy();

    await user.press(addNice);

    expect(useWatchlistStore.getState().items).toEqual([
      { symbol: "AAPL", name: "Apple" },
      { symbol: "NICE", name: "Nice Ltd" },
    ]);
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says when nothing matches", async () => {
    jest.spyOn(stockApi, "searchSymbols").mockResolvedValue({ results: [] });
    const user = userEvent.setup();

    await renderWithProviders(<AddStockScreen />);
    await user.type(screen.getByLabelText("Search stocks"), "zzzz");

    expect(await screen.findByText("No US stocks match “zzzz”.")).toBeTruthy();
  });
});
