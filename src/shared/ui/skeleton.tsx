import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  type DimensionValue,
} from "react-native";

import { useThemeColors } from "@/shared/theme/theme";

type SkeletonProps = { width: DimensionValue; height: number };

/**
 * A soft pulsing block that stands in for content that is still loading.
 * It keeps the layout stable, so nothing jumps when the real value arrives.
 * The pulse is skipped when the device asks for reduced motion.
 */
export function Skeleton({ width, height }: SkeletonProps) {
  const colors = useThemeColors();
  // `useState`, not `useAnimatedValue`: React Native Web does not have that hook.
  const [opacity] = useState(() => new Animated.Value(0.9));

  useEffect(() => {
    let pulse: Animated.CompositeAnimation | undefined;
    let isCancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (isCancelled || reduceMotion) return;
      const step = (toValue: number) =>
        Animated.timing(opacity, {
          toValue,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: Platform.OS !== "web",
        });
      pulse = Animated.loop(Animated.sequence([step(0.35), step(0.9)]));
      pulse.start();
    });

    return () => {
      isCancelled = true;
      pulse?.stop();
    };
  }, [opacity]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: height / 2,
        backgroundColor: colors.skeleton,
        opacity,
      }}
    />
  );
}
