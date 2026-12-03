import { DarkTheme, DefaultTheme } from "expo-router";
import { useColorScheme } from "react-native";

const lightColors = {
  background: "#F4F5F7",
  surface: "#FFFFFF",
  surfaceHover: "#EEF1F5",
  skeleton: "#DDE1E7",
  skeletonShine: "#F6F8FA",
  text: "#11181C",
  textSecondary: "#5B6470",
  border: "#E1E4E8",
  accent: "#1F5FD0",
  positive: "#0A7A43",
  negative: "#C22727",
};

const darkColors: ThemeColors = {
  background: "#0B0D10",
  surface: "#16191D",
  surfaceHover: "#20252B",
  skeleton: "#2B3138",
  skeletonShine: "#3D4650",
  text: "#F2F4F6",
  textSecondary: "#9BA3AE",
  border: "#272C33",
  accent: "#7DB0FF",
  positive: "#3DD68C",
  negative: "#FF7B72",
};

export type ThemeColors = typeof lightColors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

/** The widest the content gets on large (desktop) screens. */
export const CONTENT_MAX_WIDTH = 640;

/** Colors that follow the device's light or dark setting. */
export function useThemeColors(): ThemeColors {
  return useColorScheme() === "dark" ? darkColors : lightColors;
}

/** The same colors in the shape the navigation header expects. */
export function useNavigationTheme() {
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? darkColors : lightColors;
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.accent,
    },
  };
}
