import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from "react-native-reanimated";

const SINE = { easing: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2 };

const PARTICLES = [
  { left: "10%",  top: "14%",  size: 260, color: "#FFFFFF", maxOpacity: 0.12, delay: 0 },
  { left: "80%",  top: "5%",   size: 180, color: "#CCCCCC", maxOpacity: 0.09, delay: 700 },
  { left: "60%",  top: "50%",  size: 200, color: "#AAAAAA", maxOpacity: 0.10, delay: 1400 },
  { left: "-4%",  top: "62%",  size: 160, color: "#FFFFFF", maxOpacity: 0.07, delay: 350 },
  { left: "88%",  top: "38%",  size: 120, color: "#888888", maxOpacity: 0.08, delay: 1100 },
  { left: "42%",  top: "82%",  size: 180, color: "#CCCCCC", maxOpacity: 0.09, delay: 2100 },
  { left: "22%",  top: "44%",  size: 90,  color: "#FFFFFF", maxOpacity: 0.06, delay: 550 },
  { left: "93%",  top: "72%",  size: 140, color: "#888888", maxOpacity: 0.07, delay: 1800 },
  { left: "52%",  top: "9%",   size: 100, color: "#FFFFFF", maxOpacity: 0.08, delay: 900 },
  { left: "35%",  top: "28%",  size: 70,  color: "#CCCCCC", maxOpacity: 0.05, delay: 1600 },
  { left: "70%",  top: "20%",  size: 50,  color: "#FFFFFF", maxOpacity: 0.10, delay: 300 },
  { left: "15%",  top: "75%",  size: 60,  color: "#AAAAAA", maxOpacity: 0.06, delay: 2400 },
];

function Particle({
  left, top, size, color, maxOpacity, delay,
}: {
  left: string; top: string; size: number; color: string; maxOpacity: number; delay: number;
}) {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(maxOpacity * 0.3);

  useEffect(() => {
    const dur = 3500 + (delay % 2000);
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.3, { duration: dur, ...SINE }),
          withTiming(0.6, { duration: dur, ...SINE })
        ),
        -1,
        false
      )
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(maxOpacity, { duration: dur - 300, ...SINE }),
          withTiming(maxOpacity * 0.15, { duration: dur - 300, ...SINE })
        ),
        -1,
        false
      )
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  const half = size / 2;

  return (
    <Animated.View
      style={[
        animStyle,
        {
          position: "absolute",
          left: left as any,
          top: top as any,
          width: size,
          height: size,
          marginLeft: -half,
          marginTop: -half,
          borderRadius: half,
          backgroundColor: color,
          shadowColor: color,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.9,
          shadowRadius: size * 0.4,
        },
      ]}
    />
  );
}

export default function ParticleBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {PARTICLES.map((p, i) => (
        <Particle key={i} {...p} />
      ))}
    </View>
  );
}
