import { Platform } from "react-native";

/** The deployed API. The Android app and local development call it. */
const DEPLOYED_API_URL = "https://stock-watchlist-wine-delta.vercel.app";

/**
 * Where the app finds `/api/*`:
 * 1. `EXPO_PUBLIC_API_URL` when set (for example a local `vercel dev`).
 * 2. The deployed website calls its own origin, so previews use their own API.
 * 3. Everything else (Android, local development) calls the deployed API.
 */
export function resolveApiBaseUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (override) return override.replace(/\/+$/, "");
  if (Platform.OS === "web" && !__DEV__) return "";
  return DEPLOYED_API_URL;
}
