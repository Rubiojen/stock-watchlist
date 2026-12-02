import { Link } from "expo-router";
import { Platform, Pressable, StyleSheet, Text } from "react-native";

import { spacing, useThemeColors } from "@/shared/theme/theme";

type AddStockLinkProps = {
  /** "header" is plain text for the top bar; "primary" is a filled button. */
  variant: "header" | "primary";
};

/** Opens the add-stock screen. */
export function AddStockLink({ variant }: AddStockLinkProps) {
  const colors = useThemeColors();
  const isPrimary = variant === "primary";

  return (
    <Link href="/add" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Add a stock"
        hitSlop={spacing.sm}
        // One plain style object: `Link asChild` accepts neither a style
        // function nor a style array on its child.
        style={
          isPrimary
            ? StyleSheet.flatten([
                styles.primary,
                { backgroundColor: colors.accent },
              ])
            : styles.header
        }
      >
        <Text
          style={[
            styles.label,
            { color: isPrimary ? colors.surface : colors.accent },
          ]}
        >
          {isPrimary ? "Add a stock" : "+ Add"}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  // The web header gives its buttons no side margin; the native one does.
  header: { marginRight: Platform.OS === "web" ? spacing.lg : 0 },
  primary: {
    alignSelf: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: "center",
  },
  label: { fontSize: 16, fontWeight: "600" },
});
