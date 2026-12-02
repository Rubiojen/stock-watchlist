import { Stack } from "expo-router";

import { AddStockLink } from "@/features/watchlist/add-stock-link";
import { WatchlistScreen } from "@/features/watchlist/watchlist-screen";

export default function WatchlistRoute() {
  return (
    <>
      <Stack.Screen options={{ headerRight: HeaderAddLink }} />
      <WatchlistScreen />
    </>
  );
}

function HeaderAddLink() {
  return <AddStockLink variant="header" />;
}
