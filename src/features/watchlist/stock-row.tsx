import { StyleSheet, Text, View } from "react-native";

import { formatPrice } from "@/shared/format/format";
import { spacing, useThemeColors } from "@/shared/theme/theme";
import { PriceChange } from "@/shared/ui/price-change";

import type { WatchlistRow } from "./watchlist-rows";

type StockRowProps = { row: WatchlistRow };

/** One stock: symbol and name on one side, last price and change on the other. */
export function StockRow({ row }: StockRowProps) {
  const colors = useThemeColors();

  return (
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
        ) : (
          <Text style={[styles.placeholder, { color: colors.textSecondary }]}>
            {row.status === "loading" ? "Loading…" : "No price available"}
          </Text>
        )}
      </View>
    </View>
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
    minHeight: 64,
  },
  identity: { flexShrink: 1, gap: 2 },
  symbol: { fontSize: 17, fontWeight: "700" },
  name: { fontSize: 13 },
  numbers: { alignItems: "flex-end", gap: 2 },
  price: {
    fontSize: 17,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  placeholder: { fontSize: 14 },
});
