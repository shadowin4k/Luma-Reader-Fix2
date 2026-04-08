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
  { left: "12%", top: "18%", size: 220, color: "#7C6FFF", maxOpacity: 0.18, delay: 0 },
  { left: "78%", top: "6%",  size: 160, color: "#22D3EE", maxOpacity: 0.14, delay: 700 },
  { left: "65%", top: "55%", size: 180, color: "#6C63FF", maxOpacity: 0.16, delay: 1400 },
  { left: "-5%", top: "60%", size: 140, color: "#A78BFA", maxOpacity: 0.12, delay: 350 },
  { left: "85%", top: "35%", size: 100, color: "#22D3EE", maxOpacity: 0.10, delay: 1100 },
  { left: "40%", top: "85%", size: 160, color: "#7C6FFF", maxOpacity: 0.13, delay: 2100 },
  { left: "25%", top: "45%", size: 80,  color: "#22D3EE", maxOpacity: 0.08, delay: 550 },
  { left: "92%", top: "75%", size: 120, color: "#A78BFA", maxOpacity: 0.10, delay: 1800 },
  { left: "55%", top: "10%", size: 90,  color: "#7C6FFF", maxOpacity: 0.09, delay: 900 },
];

function Particle({
  left, top, size, color, maxOpacity, delay,
}: {
  left: string; top: string; size: number; color: string; maxOpacity: number; delay: number;
}) {
  const scale = useSharedValue(0.7);
  const opacity = useSharedValue(maxOpacity * 0.4);

  useEffect(() => {
    const dur = 3200 + (delay % 1500);
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.25, { duration: dur, ...SINE }),
          withTiming(0.7, { duration: dur, ...SINE })
        ),
        -1,
        false
      )
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(maxOpacity, { duration: dur - 200, ...SINE }),
          withTiming(maxOpacity * 0.3, { duration: dur - 200, ...SINE })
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
