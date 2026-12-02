import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { queryClient, useAppFocusTracking } from "@/shared/query/query-client";
import { useNavigationTheme } from "@/shared/theme/theme";

export default function RootLayout() {
  const navigationTheme = useNavigationTheme();
  useAppFocusTracking();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navigationTheme}>
        <Stack>
          <Stack.Screen name="index" options={{ title: "Watchlist" }} />
          <Stack.Screen
            name="add"
            options={{ title: "Add stock", presentation: "modal" }}
          />
        </Stack>
        <StatusBar style="auto" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
