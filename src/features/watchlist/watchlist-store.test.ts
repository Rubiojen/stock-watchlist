import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  DEFAULT_WATCHLIST,
  MAX_WATCHLIST_SIZE,
  useWatchlistStore,
} from "./watchlist-store";

const store = () => useWatchlistStore.getState();

beforeEach(() => {
  useWatchlistStore.setState({ items: DEFAULT_WATCHLIST });
});

describe("watchlist store", () => {
  it("starts with at least five stocks", () => {
    expect(store().items.length).toBeGreaterThanOrEqual(5);
  });

  it("adds a new stock at the end", () => {
    expect(store().addItem({ symbol: "NICE", name: "NICE" })).toBe("added");
    expect(store().items.at(-1)).toEqual({ symbol: "NICE", name: "NICE" });
  });

  it("does not add the same stock twice", () => {
    expect(store().addItem({ symbol: "AAPL", name: "Apple" })).toBe(
      "duplicate",
    );
    expect(store().items).toHaveLength(DEFAULT_WATCHLIST.length);
  });

  it("stops at the size the API accepts in one request", () => {
    useWatchlistStore.setState({
      items: Array.from({ length: MAX_WATCHLIST_SIZE }, (_, index) => ({
        symbol: `S${index}`,
        name: `Stock ${index}`,
      })),
    });

    expect(store().addItem({ symbol: "NICE", name: "NICE" })).toBe("full");
    expect(store().items).toHaveLength(MAX_WATCHLIST_SIZE);
  });

  it("removes a stock", () => {
    store().removeItem("AAPL");

    expect(store().items.map((item) => item.symbol)).not.toContain("AAPL");
    expect(store().items).toHaveLength(DEFAULT_WATCHLIST.length - 1);
  });

  it("becomes ready with the current list when saved data is unreadable", async () => {
    useWatchlistStore.setState({ isHydrated: false });
    await AsyncStorage.setItem("watchlist", "{broken");

    await useWatchlistStore.persist.rehydrate();

    expect(store().isHydrated).toBe(true);
    expect(store().items).toEqual(DEFAULT_WATCHLIST);
  });
});
