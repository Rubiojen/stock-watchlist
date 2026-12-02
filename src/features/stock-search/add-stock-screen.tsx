import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  MAX_WATCHLIST_SIZE,
  useWatchlistStore,
} from "@/features/watchlist/watchlist-store";
import {
  MAX_SEARCH_QUERY_LENGTH,
  type SearchResult,
} from "@/shared/contract/stock-api";
import {
  CONTENT_MAX_WIDTH,
  spacing,
  useThemeColors,
} from "@/shared/theme/theme";

import { SearchResultRow } from "./search-result-row";
import { useStockSearch } from "./use-stock-search";

export function AddStockScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [text, setText] = useState("");
  const search = useStockSearch(text);

  const items = useWatchlistStore((state) => state.items);
  const addItem = useWatchlistStore((state) => state.addItem);
  const watchedSymbols = new Set(items.map((item) => item.symbol));
  const isFull = items.length >= MAX_WATCHLIST_SIZE;

  function close() {
    // Opened directly by URL on web, there is no screen to go back to.
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function handleAdd(result: SearchResult) {
    if (addItem(result) === "added") close();
  }

  function handleSubmit() {
    const firstNew = search.results.find(
      (result) => !watchedSymbols.has(result.symbol),
    );
    if (firstNew && !isFull) handleAdd(firstNew);
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + spacing.xl },
      ]}
      keyboardShouldPersistTaps="handled"
      data={search.results}
      keyExtractor={(result) => result.symbol}
      renderItem={({ item }) => (
        <SearchResultRow
          result={item}
          isInWatchlist={watchedSymbols.has(item.symbol)}
          canAdd={!isFull}
          onAdd={handleAdd}
        />
      )}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={handleSubmit}
            // Web: Esc closes the screen, like a dialog.
            onKeyPress={(event) => {
              if (event.nativeEvent.key === "Escape") close();
            }}
            placeholder="Company or ticker, e.g. Apple or AAPL"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Search stocks"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            maxLength={MAX_SEARCH_QUERY_LENGTH}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                outlineColor: colors.accent,
              },
            ]}
          />
          {isFull ? (
            <Text style={[styles.message, { color: colors.negative }]}>
              Your watchlist is full ({MAX_WATCHLIST_SIZE} stocks). Remove one
              to add another.
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <SearchStatus
          hasQuery={search.hasQuery}
          query={search.query}
          isSearching={search.isSearching}
          hasError={search.hasError}
          onRetry={search.retry}
        />
      }
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

type SearchStatusProps = {
  hasQuery: boolean;
  query: string;
  isSearching: boolean;
  hasError: boolean;
  onRetry: () => void;
};

/** What to show when there are no results to list. */
function SearchStatus({
  hasQuery,
  query,
  isSearching,
  hasError,
  onRetry,
}: SearchStatusProps) {
  const colors = useThemeColors();

  if (!hasQuery) {
    return (
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        Search US stocks by company name or ticker symbol.
      </Text>
    );
  }
  if (isSearching) {
    return <ActivityIndicator style={styles.spinner} color={colors.accent} />;
  }
  if (hasError) {
    return (
      <View style={styles.errorBox} accessibilityRole="alert">
        <Text style={[styles.message, { color: colors.negative }]}>
          Search failed.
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
    <Text style={[styles.message, { color: colors.textSecondary }]}>
      No US stocks match “{query}”.
    </Text>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    padding: spacing.lg,
  },
  header: { gap: spacing.md, paddingBottom: spacing.md },
  input: {
    fontSize: 16,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 48,
  },
  separator: { height: spacing.sm },
  message: { fontSize: 14, textAlign: "center" },
  spinner: { paddingVertical: spacing.lg },
  errorBox: { alignItems: "center", gap: spacing.sm },
  retry: { fontSize: 14, fontWeight: "600" },
});
