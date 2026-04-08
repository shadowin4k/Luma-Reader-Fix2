import React, { useEffect } from "react";
import { View, StyleSheet, Platform } from "react-native";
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
  { left: "10%",  top: "14%",  size: 280, color: "#FFFFFF", maxOpacity: 0.15, glowSize: 120, delay: 0 },
  { left: "80%",  top: "5%",   size: 190, color: "#DDDDDD", maxOpacity: 0.11, glowSize: 90,  delay: 700 },
  { left: "60%",  top: "50%",  size: 210, color: "#BBBBBB", maxOpacity: 0.12, glowSize: 100, delay: 1400 },
  { left: "-4%",  top: "62%",  size: 170, color: "#FFFFFF", maxOpacity: 0.09, glowSize: 80,  delay: 350 },
  { left: "88%",  top: "38%",  size: 130, color: "#999999", maxOpacity: 0.10, glowSize: 60,  delay: 1100 },
  { left: "42%",  top: "82%",  size: 190, color: "#CCCCCC", maxOpacity: 0.11, glowSize: 90,  delay: 2100 },
  { left: "22%",  top: "44%",  size: 95,  color: "#FFFFFF", maxOpacity: 0.08, glowSize: 50,  delay: 550 },
  { left: "93%",  top: "72%",  size: 150, color: "#AAAAAA", maxOpacity: 0.09, glowSize: 70,  delay: 1800 },
  { left: "52%",  top: "9%",   size: 110, color: "#FFFFFF", maxOpacity: 0.10, glowSize: 60,  delay: 900 },
  { left: "35%",  top: "28%",  size: 75,  color: "#CCCCCC", maxOpacity: 0.07, glowSize: 40,  delay: 1600 },
  { left: "70%",  top: "20%",  size: 55,  color: "#FFFFFF", maxOpacity: 0.12, glowSize: 30,  delay: 300 },
  { left: "15%",  top: "75%",  size: 65,  color: "#BBBBBB", maxOpacity: 0.08, glowSize: 35,  delay: 2400 },
];

function Particle({
  left, top, size, color, maxOpacity, glowSize, delay,
}: {
  left: string; top: string; size: number; color: string; maxOpacity: number; glowSize: number; delay: number;
}) {
  const scale = useSharedValue(0.55);
  const opacity = useSharedValue(maxOpacity * 0.25);

  useEffect(() => {
    const dur = 4000 + (delay % 2500);
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.35, { duration: dur, ...SINE }),
          withTiming(0.55, { duration: dur, ...SINE })
        ),
        -1,
        false
      )
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(maxOpacity, { duration: dur - 400, ...SINE }),
          withTiming(maxOpacity * 0.12, { duration: dur - 400, ...SINE })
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

  const glowStyle = Platform.OS === "web"
    ? { boxShadow: `0 0 ${glowSize}px ${glowSize * 0.6}px ${color}` } as any
    : {
        shadowColor: color,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.95,
        shadowRadius: glowSize,
        elevation: 20,
      };

  return (
    <Animated.View
      style={[
        animStyle,
        glowStyle,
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
