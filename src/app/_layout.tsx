import { QueryClientProvider } from "@tanstack/react-query";
import { Stack, ThemeProvider, type NativeStackHeaderProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { queryClient, useAppFocusTracking } from "@/shared/query/query-client";
import { useNavigationTheme } from "@/shared/theme/theme";
import { WebHeader } from "@/shared/ui/web-header";

// The navigator calls `header` as a plain function, so the header must be
// returned as an element for its hooks to belong to their own component.
function renderWebHeader(props: NativeStackHeaderProps) {
  return <WebHeader {...props} />;
}

export default function RootLayout() {
  const navigationTheme = useNavigationTheme();
  useAppFocusTracking();

  return (
    <GestureHandlerRootView>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          <Stack
            screenOptions={{
              // Android keeps its native app bar; web gets a bar that lines up
              // with the centered content.
              header: Platform.OS === "web" ? renderWebHeader : undefined,
            }}
          >
            <Stack.Screen name="index" options={{ title: "Watchlist" }} />
            <Stack.Screen
              name="add"
              options={{ title: "Add stock", presentation: "modal" }}
            />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
