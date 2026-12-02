import { focusManager, QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Prices refresh on a timer anyway, so one quick retry is enough.
      retry: 1,
      // Always try the request, also when the browser reports "offline".
      // A failed load then shows the same clear message on web and Android,
      // and the next timed refresh recovers by itself.
      networkMode: "always",
    },
  },
});

/**
 * Tells TanStack Query when the native app is in the foreground, so timed
 * refreshes pause in the background and resume on return. On web the library
 * already follows the browser tab's visibility.
 */
export function useAppFocusTracking() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const subscription = AppState.addEventListener("change", (status) => {
      focusManager.setFocused(status === "active");
    });
    return () => subscription.remove();
  }, []);
}
