import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatPrice } from "@/shared/format/format";
import { spacing, useThemeColors } from "@/shared/theme/theme";
import { PriceChange } from "@/shared/ui/price-change";
import type { PressableState } from "@/shared/ui/pressable-state";
import { Shimmer } from "@/shared/ui/shimmer";

import { SwipeToRemove } from "./swipe-to-remove";
import type { WatchlistRow } from "./watchlist-rows";

type StockRowProps = {
  row: WatchlistRow;
  onRemove: (symbol: string) => void;
};

/** One stock: symbol and name, last price and change. Remove with ✕ or a swipe. */
export function StockRow({ row, onRemove }: StockRowProps) {
  const colors = useThemeColors();

  return (
    <SwipeToRemove onRemove={() => onRemove(row.symbol)}>
      <View
        style={[
          styles.row,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.identity}>
          <Text style={[styles.symbol, { color: colors.text }]}>
            {row.symbol}
          </Text>
          <Text
            style={[styles.name, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {row.name}
          </Text>
        </View>

        <View style={styles.numbers}>
          {row.status === "ready" ? (
            <>
              <Text style={[styles.price, { color: colors.text }]}>
                {formatPrice(row.quote.price)}
              </Text>
              <PriceChange changePercent={row.quote.changePercent} />
            </>
          ) : row.status === "loading" ? (
            <View
              style={styles.loading}
              accessible
              accessibilityLabel="Loading price"
            >
              <Shimmer style={styles.bar} />
              <Shimmer style={styles.shortBar} />
            </View>
          ) : (
            <Text style={[styles.placeholder, { color: colors.textSecondary }]}>
              No price available
            </Text>
          )}
        </View>

        <Pressable
          onPress={() => onRemove(row.symbol)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${row.symbol} from watchlist`}
          hitSlop={spacing.sm}
          style={({ pressed, hovered }: PressableState) => [
            styles.remove,
            hovered && { backgroundColor: colors.surfaceHover },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.removeIcon, { color: colors.textSecondary }]}>
            ✕
          </Text>
        </Pressable>
      </View>
    </SwipeToRemove>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 64,
  },
  identity: { flex: 1, gap: 2 },
  symbol: { fontSize: 17, fontWeight: "700" },
  name: { fontSize: 13 },
  // A fixed height for all three states, so rows do not jump.
  numbers: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 2,
    minHeight: 42,
  },
  price: {
    fontSize: 17,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  placeholder: { fontSize: 14 },
  loading: { alignItems: "flex-end", gap: 8 },
  bar: { width: 76, height: 16, borderRadius: 8 },
  shortBar: { width: 56, height: 12, borderRadius: 6 },
  remove: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
  },
  removeIcon: { fontSize: 16 },
  pressed: { opacity: 0.5 },
});
