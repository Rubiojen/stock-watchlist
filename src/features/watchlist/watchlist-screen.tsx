import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { formatClock } from "@/shared/format/format";
import {
  CONTENT_MAX_WIDTH,
  spacing,
  useThemeColors,
} from "@/shared/theme/theme";

import { StockRow } from "./stock-row";
import { useWatchlist } from "./use-watchlist";
import { QUOTES_REFRESH_MS } from "./use-watchlist-quotes";

export function WatchlistScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { isReady, rows, updatedAt, hasLoadError, refresh, removeItem } =
    useWatchlist();
  const [isPullRefreshing, setPullRefreshing] = useState(false);

  async function handlePullRefresh() {
    setPullRefreshing(true);
    try {
      await refresh();
    } finally {
      setPullRefreshing(false);
    }
  }

  if (!isReady) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <Animated.FlatList
      // The rows left after a removal glide into place.
      itemLayoutAnimation={LinearTransition}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      data={rows}
      keyExtractor={(row) => row.symbol}
      renderItem={({ item }) => <StockRow row={item} onRemove={removeItem} />}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        rows.length > 0 ? (
          <StatusLine
            updatedAt={updatedAt}
            hasLoadError={hasLoadError}
            onRetry={refresh}
          />
        ) : undefined
      }
      ListEmptyComponent={
        <Text style={[styles.empty, { color: colors.textSecondary }]}>
          Your watchlist is empty. Use “+ Add” to add a stock.
        </Text>
      }
      refreshControl={
        <RefreshControl
          refreshing={isPullRefreshing}
          onRefresh={handlePullRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

type StatusLineProps = {
  updatedAt: number | null;
  hasLoadError: boolean;
  onRetry: () => void;
};

/** Says how fresh the prices are, or that loading failed and how to retry. */
function StatusLine({ updatedAt, hasLoadError, onRetry }: StatusLineProps) {
  const colors = useThemeColors();

  if (hasLoadError) {
    return (
      <View style={styles.status} accessibilityRole="alert">
        <Text style={[styles.statusText, { color: colors.negative }]}>
          {updatedAt
            ? `Could not refresh. Showing prices from ${formatClock(updatedAt)}.`
            : "Could not load prices."}
        </Text>
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          hitSlop={spacing.sm}
        >
          <Text style={[styles.retry, { color: colors.accent }]}>
            Try again
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.status}>
      <Text style={[styles.statusText, { color: colors.textSecondary }]}>
        {updatedAt
          ? `Updated ${formatClock(updatedAt)} · refreshes every ${QUOTES_REFRESH_MS / 1000} seconds`
          : "Loading prices…"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    padding: spacing.lg,
  },
  separator: { height: spacing.sm },
  status: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  statusText: { fontSize: 13, flexShrink: 1 },
  retry: { fontSize: 14, fontWeight: "600" },
  empty: { fontSize: 15, textAlign: "center", paddingVertical: spacing.xl },
});
