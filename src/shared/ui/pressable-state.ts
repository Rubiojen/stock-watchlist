import type { PressableStateCallbackType } from "react-native";

/**
 * What a `Pressable` style function receives. On web it also reports mouse
 * hover; React Native's own types leave that out.
 */
export type PressableState = PressableStateCallbackType & {
  hovered?: boolean;
};
