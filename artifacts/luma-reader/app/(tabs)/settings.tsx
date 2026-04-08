import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
} from "react-native";
import Slider from "@react-native-community/slider";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useReader } from "@/context/ReaderContext";
import ParticleBackground from "@/components/ParticleBackground";

function glowShadow(color: string, radius: number) {
  if (Platform.OS === "web") {
    return { boxShadow: `0 0 ${radius}px ${color}, 0 0 ${radius * 2}px ${color}40` } as any;
  }
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: radius,
    elevation: 12,
  };
}

function textGlow(color: string, radius: number) {
  if (Platform.OS === "web") {
    return { textShadow: `0 0 ${radius}px ${color}, 0 0 ${radius * 1.8}px ${color}` } as any;
  }
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: radius,
  };
}

const VOICES = [
  { id: "alloy",   label: "Alloy",   desc: "Balanced and natural" },
  { id: "echo",    label: "Echo",    desc: "Smooth and warm" },
  { id: "fable",   label: "Fable",   desc: "Expressive storyteller" },
  { id: "onyx",    label: "Onyx",    desc: "Deep and authoritative" },
  { id: "nova",    label: "Nova",    desc: "Bright and energetic" },
  { id: "shimmer", label: "Shimmer", desc: "Clear and crisp" },
];

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useReader();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ParticleBackground />

      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }, textGlow(colors.foreground, 10)]}>
          Settings
        </Text>
        <View style={[styles.headerDivider, { backgroundColor: colors.primary }, glowShadow(colors.primary, 6)]} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
            <Feather name="mic" size={16} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Voice</Text>
          </View>
          {VOICES.map((voice) => {
            const active = settings.voice === voice.id;
            return (
              <TouchableOpacity
                key={voice.id}
                style={[
                  styles.voiceRow,
                  { borderBottomColor: colors.border },
                  active && { backgroundColor: `${colors.primary}10` },
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  updateSettings({ voice: voice.id });
                }}
                activeOpacity={0.7}
              >
                <View style={[
                  styles.voiceIcon,
                  { backgroundColor: active ? `${colors.primary}25` : colors.muted },
                  active ? glowShadow(colors.primary, 8) : undefined,
                ]}>
                  <Feather name="volume-2" size={14} color={active ? colors.primary : colors.mutedForeground} />
                </View>
                <View style={styles.voiceInfo}>
                  <Text style={[styles.voiceName, { color: colors.foreground, fontFamily: active ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                    {voice.label}
                  </Text>
                  <Text style={[styles.voiceDesc, { color: colors.mutedForeground }]}>{voice.desc}</Text>
                </View>
                <View style={[
                  styles.checkDot,
                  { backgroundColor: active ? colors.primary : "transparent", borderWidth: active ? 0 : 1, borderColor: colors.border },
                  active ? glowShadow(colors.primary, 8) : undefined,
                ]}>
                  {active && <Feather name="check" size={12} color="#000" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.sectionHeader, { borderBottomColor: colors.border }]}>
            <Feather name="fast-forward" size={16} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Speed</Text>
          </View>
          <View style={[styles.speedHeader, { borderBottomColor: colors.border }]}>
            <Text style={[styles.speedLabel, { color: colors.foreground }]}>Playback speed</Text>
            <View style={[styles.speedBadge, { backgroundColor: `${colors.primary}18` }, glowShadow(colors.primary, 8)]}>
              <Text style={[styles.speedValue, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
                {settings.speed.toFixed(2)}x
              </Text>
            </View>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={0.25}
            maximumValue={4.0}
            step={0.05}
            value={settings.speed}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
            onValueChange={(v) => updateSettings({ speed: Math.round(v * 100) / 100 })}
          />
          <View style={styles.speedLabels}>
            <Text style={[styles.speedLabelText, { color: colors.mutedForeground }]}>0.25x</Text>
            <Text style={[styles.speedLabelText, { color: colors.mutedForeground }]}>4.0x</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.aboutRow}>
            <View style={[styles.aboutIconWrap, { backgroundColor: `${colors.primary}18` }, glowShadow(colors.primary, 12)]}>
              <Feather name="book-open" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.aboutName, { color: colors.foreground }]}>Luma Reader Pro</Text>
              <Text style={[styles.aboutVersion, { color: colors.mutedForeground }]}>Version 1.0.0</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5, marginBottom: 12 },
  headerDivider: { height: 2, width: 32, borderRadius: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  section: { borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  voiceRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12, borderBottomWidth: 1 },
  voiceIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  voiceInfo: { flex: 1 },
  voiceName: { fontSize: 15 },
  voiceDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  checkDot: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  speedHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  speedLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  speedBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  speedValue: { fontSize: 14 },
  slider: { marginHorizontal: 12, marginTop: 4 },
  speedLabels: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 14 },
  speedLabelText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  aboutRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  aboutIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  aboutName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  aboutVersion: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
});
