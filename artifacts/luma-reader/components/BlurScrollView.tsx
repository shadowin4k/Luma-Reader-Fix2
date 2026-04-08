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

const BG = "#070710";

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
      velocity.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) });
    },
  });

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(velocity.value, [0, 6, 25], [0, 0.35, 0.82], "clamp"),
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
        {children}
      </Animated.ScrollView>

      <Animated.View
        style={[StyleSheet.absoluteFill, { zIndex: 20 }, overlayStyle]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={[BG, "transparent", "transparent", BG]}
          locations={[0, 0.18, 0.82, 1]}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}
