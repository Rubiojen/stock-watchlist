import { useRouter, type NativeStackHeaderProps } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  CONTENT_MAX_WIDTH,
  spacing,
  useThemeColors,
} from "@/shared/theme/theme";

/**
 * The top bar on web. Its content lines up with the page's centered column,
 * so it also looks right on a wide desktop window. Android keeps its native
 * app bar instead.
 */
export function WebHeader({
  options,
  route,
  back,
  navigation,
}: NativeStackHeaderProps) {
  const colors = useThemeColors();
  const router = useRouter();
  const isHome = route.name === "index";

  function goBack() {
    // Opened directly by URL, there is no earlier screen to return to.
    if (back) navigation.goBack();
    else router.replace("/");
  }

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: colors.surface, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.content}>
        {isHome ? null : (
          <Pressable
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={spacing.sm}
          >
            <Text style={[styles.back, { color: colors.accent }]}>←</Text>
          </Pressable>
        )}
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
          numberOfLines={1}
        >
          {options.title}
        </Text>
        {options.headerRight?.({
          tintColor: colors.accent,
          canGoBack: Boolean(back),
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  content: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 56,
  },
  back: { fontSize: 22 },
  title: { flex: 1, fontSize: 20, fontWeight: "700" },
});
