import { Pressable, StyleSheet, Text, View } from "react-native";

import type { SearchResult } from "@/shared/contract/stock-api";
import { spacing, useThemeColors } from "@/shared/theme/theme";
import type { PressableState } from "@/shared/ui/pressable-state";

type SearchResultRowProps = {
  result: SearchResult;
  isInWatchlist: boolean;
  canAdd: boolean;
  onAdd: (result: SearchResult) => void;
};

/** One search result. Pressing it adds the stock, unless it is already there. */
export function SearchResultRow({
  result,
  isInWatchlist,
  canAdd,
  onAdd,
}: SearchResultRowProps) {
  const colors = useThemeColors();
  const isDisabled = isInWatchlist || !canAdd;

  return (
    <Pressable
      onPress={() => onAdd(result)}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      accessibilityLabel={
        isInWatchlist
          ? `${result.symbol}, ${result.name}, already in your watchlist`
          : `Add ${result.symbol}, ${result.name}`
      }
      style={({ pressed, hovered }: PressableState) => [
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
        hovered && !isDisabled && { backgroundColor: colors.surfaceHover },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.identity}>
        <Text style={[styles.symbol, { color: colors.text }]}>
          {result.symbol}
        </Text>
        <Text
          style={[styles.name, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {result.name}
        </Text>
      </View>

      <Text
        style={[
          styles.action,
          { color: isDisabled ? colors.textSecondary : colors.accent },
        ]}
      >
        {isInWatchlist ? "✓ Added" : "+ Add"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 60,
  },
  pressed: { opacity: 0.6 },
  identity: { flexShrink: 1, gap: 2 },
  symbol: { fontSize: 17, fontWeight: "700" },
  name: { fontSize: 13 },
  action: { fontSize: 15, fontWeight: "600" },
});
