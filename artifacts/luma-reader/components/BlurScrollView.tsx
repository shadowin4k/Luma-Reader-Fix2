import React from "react";
import { View, ScrollViewProps, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

const BG = "#000000";

type Props = ScrollViewProps & { children: React.ReactNode };

export default function BlurScrollView({ children, style, contentContainerStyle, ...rest }: Props) {
  const velocity = useSharedValue(0);
  const lastY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      "worklet";
      const y = event.contentOffset.y;
      const delta = Math.abs(y - lastY.value);
      lastY.value = y;
      velocity.value = delta;
      velocity.value = withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) });
    },
  });

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(velocity.value, [0, 5, 30], [0, 0.45, 0.92], "clamp"),
  }));

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleY: interpolate(velocity.value, [0, 20, 50], [1, 1.008, 1.016], "clamp") },
    ],
  }));

  return (
    <View style={[{ flex: 1 }, style]}>
      <Animated.ScrollView
        {...rest}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={scaleStyle}>
          {children}
        </Animated.View>
      </Animated.ScrollView>

      <Animated.View
        style={[StyleSheet.absoluteFill, { zIndex: 20 }, overlayStyle]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={[BG, "transparent", "transparent", BG]}
          locations={[0, 0.12, 0.88, 1]}
          style={{ flex: 1 }}
        />
      </Animated.View>

      <Animated.View
        style={[StyleSheet.absoluteFill, { zIndex: 21 }, overlayStyle]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.3)", "rgba(0,0,0,0.3)", "transparent"]}
          locations={[0, 0.3, 0.7, 1]}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}
