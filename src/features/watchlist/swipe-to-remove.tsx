import type { ReactNode } from "react";
import { StyleSheet, Text } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { spacing, useThemeColors } from "@/shared/theme/theme";

type SwipeToRemoveProps = { onRemove: () => void; children: ReactNode };

/**
 * Swipe a row left past its middle to remove it. It is a shortcut: the row
 * keeps its ✕ button for mouse, keyboard and screen-reader users.
 */
export function SwipeToRemove({ onRemove, children }: SwipeToRemoveProps) {
  return (
    <Swipeable
      overshootRight={false}
      onSwipeableOpen={onRemove}
      containerStyle={styles.container}
      renderRightActions={(progress) => <RemoveAction progress={progress} />}
    >
      {children}
    </Swipeable>
  );
}

/**
 * The red area the row uncovers. It fades in as the swipe starts, and is
 * decoration only: screen readers use the ✕ button.
 */
function RemoveAction({ progress }: { progress: SharedValue<number> }) {
  const colors = useThemeColors();
  const fade = useAnimatedStyle(() => ({
    opacity: Math.min(progress.value * 4, 1),
  }));

  return (
    <Animated.View
      aria-hidden
      style={[styles.action, { backgroundColor: colors.negative }, fade]}
    >
      <Text style={[styles.label, { color: colors.surface }]}>Remove</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: 12, overflow: "hidden" },
  // As wide as the row, so a full swipe carries the row off the screen.
  action: {
    width: "100%",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  label: { fontSize: 15, fontWeight: "600" },
});
