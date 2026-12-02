import { StyleSheet, Text } from "react-native";

import { formatPercent } from "@/shared/format/format";
import { useThemeColors } from "@/shared/theme/theme";

type PriceChangeProps = { changePercent: number };

/**
 * The day's change in percent. Direction is shown by an arrow and a sign,
 * not by color alone.
 */
export function PriceChange({ changePercent }: PriceChangeProps) {
  const colors = useThemeColors();
  const label = formatPercent(changePercent);
  const isFlat = label === "0.00%";
  const isUp = changePercent > 0 && !isFlat;

  const color = isFlat
    ? colors.textSecondary
    : isUp
      ? colors.positive
      : colors.negative;
  const arrow = isFlat ? "" : isUp ? "▲ " : "▼ ";
  const spoken = isFlat ? "No change" : `${isUp ? "Up" : "Down"} ${label}`;

  return (
    <Text style={[styles.text, { color }]} accessibilityLabel={spoken}>
      {arrow}
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
