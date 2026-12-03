import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { css, useReducedMotion } from "react-native-reanimated";

import { useThemeColors } from "@/shared/theme/theme";

/**
 * A placeholder bar with a band of light sweeping across it. The animation
 * is declared as a style, so the same code runs on Android and on web.
 */
export function Shimmer({ style }: { style: ViewStyle }) {
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();

  return (
    <View style={[styles.bar, style, { backgroundColor: colors.skeleton }]}>
      {!reduceMotion && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.sweep,
            {
              backgroundImage: `linear-gradient(90deg, transparent, ${colors.skeletonShine}, transparent)`,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = css.create({
  bar: { overflow: "hidden" },
  sweep: {
    animationName: {
      from: { transform: [{ translateX: "-100%" }] },
      to: { transform: [{ translateX: "100%" }] },
    },
    animationDuration: "1.2s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
});
