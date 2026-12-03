/**
 * Runs with React Native Web in a browser-like page (see the "web" Jest
 * project). The other tests run with the native renderer, which cannot catch
 * an API that exists on Android but not on web.
 */
import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { stockApi } from "@/shared/api-client/stock-api";
import type { QuotesResponse } from "@/shared/contract/stock-api";

import { WatchlistScreen } from "./watchlist-screen";
import { useWatchlistStore } from "./watchlist-store";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

async function waitUntil(isTrue: () => boolean) {
  for (let attempt = 0; attempt < 100 && !isTrue(); attempt++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  }
  expect(isTrue()).toBe(true);
}

afterEach(() => {
  jest.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("WatchlistScreen on web", () => {
  it("shows loading placeholders, then the prices", async () => {
    useWatchlistStore.setState({ items: [{ symbol: "AAPL", name: "Apple" }] });
    let answer: (response: QuotesResponse) => void = () => {};
    jest.spyOn(stockApi, "getQuotes").mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const page = document.createElement("div");
    document.body.append(page);
    const root = createRoot(page);
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    await act(async () => {
      root.render(
        <GestureHandlerRootView>
          <QueryClientProvider client={queryClient}>
            <SafeAreaProvider>
              <WatchlistScreen />
            </SafeAreaProvider>
          </QueryClientProvider>
        </GestureHandlerRootView>,
      );
    });

    await waitUntil(
      () => page.querySelector('[aria-label="Loading price"]') !== null,
    );
    expect(page.textContent).toContain("Loading prices…");

    await act(async () => {
      answer({
        quotes: [
          {
            symbol: "AAPL",
            price: 351.19,
            change: -2.81,
            changePercent: -0.79,
            previousClose: 354,
          },
        ],
        unavailable: [],
      });
    });

    await waitUntil(() => page.textContent?.includes("$351.19") ?? false);
    expect(page.querySelector('[aria-label="Down −0.79%"]')).not.toBeNull();

    act(() => root.unmount());
  });
});
