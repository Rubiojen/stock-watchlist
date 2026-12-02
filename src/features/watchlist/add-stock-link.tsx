import { Link } from "expo-router";
import { Pressable, Text } from "react-native";

import { spacing, useThemeColors } from "@/shared/theme/theme";

/** The "+ Add" link in the top bar. Opens the add-stock screen. */
export function AddStockLink() {
  const colors = useThemeColors();

  return (
    <Link href="/add" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Add a stock"
        hitSlop={spacing.sm}
      >
        <Text style={{ fontSize: 16, fontWeight: "600", color: colors.accent }}>
          + Add
        </Text>
      </Pressable>
    </Link>
  );
}
