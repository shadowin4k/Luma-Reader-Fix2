import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from "expo-audio";

import { useColors } from "@/hooks/useColors";
import ParticleBackground from "@/components/ParticleBackground";
import BlurScrollView from "@/components/BlurScrollView";

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];

const VOICES_LIST = [
  { id: "alloy",   label: "Alloy" },
  { id: "echo",    label: "Echo" },
  { id: "fable",   label: "Fable" },
  { id: "onyx",    label: "Onyx" },
  { id: "nova",    label: "Nova" },
  { id: "shimmer", label: "Shimmer" },
];

function glowShadow(color: string, radius: number) {
  if (Platform.OS === "web") {
    return { boxShadow: `0 0 ${radius}px ${color}, 0 0 ${radius * 2}px ${color}40` } as any;
  }
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: radius,
    elevation: 14,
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

export default function ReaderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{
    id: string; text: string; title: string;
    language: string; wordCount: string; voice: string; speed: string;
  }>();

  const { text = "", title = "Untitled", language = "Unknown", wordCount = "0" } = params;
  const initialVoice = params.voice ?? "nova";
  const initialSpeed = parseFloat(params.speed ?? "1.0");

  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(initialVoice);
  const [selectedSpeed, setSelectedSpeed] = useState(initialSpeed);
  const [showVoicePanel, setShowVoicePanel] = useState(false);
  const [audioUri, setAudioUri] = useState<string | undefined>(undefined);

  const player = useAudioPlayer(audioUri ? { uri: audioUri } : undefined);
  const status = useAudioPlayerStatus(player);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentModeIOS: true });
    return () => { player.remove(); };
  }, []);

  const handleSpeak = useCallback(async () => {
    if (!text) return;
    setIsLoadingAudio(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/reader/speak`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice: selectedVoice, speed: selectedSpeed }),
        }
      );
      if (!response.ok) throw new Error("TTS failed");
      const data = await response.json() as { audioBase64: string; durationEstimate: number };
      const uri = `data:audio/mp3;base64,${data.audioBase64}`;
      setAudioUri(uri);
      setTimeout(() => { player.play(); }, 100);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Playback error", "Could not generate audio. Please check your connection.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoadingAudio(false);
    }
  }, [text, selectedVoice, selectedSpeed, player]);

  const handleStop = useCallback(() => {
    player.pause();
    player.seekTo(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [player]);

  const handlePauseResume = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (status.playing) { player.pause(); } else { player.play(); }
  }, [status.playing, player]);

  const isPlaying = status.playing;
  const duration = status.duration ?? 1;
  const position = status.currentTime ?? 0;
  const playbackProgress = duration > 0 ? position / duration : 0;
  const isLoaded = !!audioUri;
  const estimatedReadTime = Math.ceil(parseInt(wordCount) / 200);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ParticleBackground />

      <View style={[styles.topBar, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => { router.back(); }}
          activeOpacity={0.7}
        >
          <Feather name="x" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: colors.mutedForeground }]} numberOfLines={1}>
          Reader
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <BlurScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 160 }]}
      >
        <View style={styles.meta}>
          <Text style={[styles.docTitle, { color: colors.foreground }, textGlow(colors.foreground, 10)]}>{title}</Text>
          <View style={styles.chips}>
            <View style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Text style={[styles.chipText, { color: colors.mutedForeground }]}>{language}</Text>
            </View>
            <View style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Text style={[styles.chipText, { color: colors.mutedForeground }]}>{wordCount} words</Text>
            </View>
            <View style={[styles.chip, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Text style={[styles.chipText, { color: colors.mutedForeground }]}>~{estimatedReadTime} min</Text>
            </View>
          </View>
        </View>

        {isLoaded && (
          <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { width: `${playbackProgress * 100}%` as any, backgroundColor: colors.primary }, glowShadow(colors.primary, 4)]} />
          </View>
        )}

        <Text style={[styles.bodyText, { color: colors.foreground }]}>{text}</Text>
      </BlurScrollView>

      <View style={[styles.playerBar, { paddingBottom: bottomPad + 16, backgroundColor: colors.cardSolid, borderTopColor: colors.border }]}>
        {showVoicePanel ? (
          <View style={styles.voicePanel}>
            <Text style={[styles.panelLabel, { color: colors.mutedForeground }]}>Voice</Text>
            <View style={styles.voiceChips}>
              {VOICES_LIST.map((v) => {
                const active = selectedVoice === v.id;
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[
                      styles.voiceChip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                      active ? glowShadow(colors.primary, 10) : undefined,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedVoice(v.id);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.voiceChipText, { color: active ? "#000" : colors.mutedForeground }]}>
                      {v.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[styles.panelLabel, { color: colors.mutedForeground, marginTop: 8 }]}>Speed</Text>
            <View style={styles.voiceChips}>
              {SPEED_OPTIONS.map((s) => {
                const active = selectedSpeed === s;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.voiceChip,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                      active ? glowShadow(colors.primary, 10) : undefined,
                    ]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedSpeed(s);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.voiceChipText, { color: active ? "#000" : colors.mutedForeground }]}>
                      {s}x
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={[styles.closePanelBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => setShowVoicePanel(false)}
            >
              <Feather name="chevron-down" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.controls}>
            <TouchableOpacity
              style={[styles.controlBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
              onPress={() => setShowVoicePanel(true)}
              activeOpacity={0.75}
            >
              <Feather name="sliders" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.playBtn,
                {
                  borderColor: isLoaded ? colors.primary : colors.border,
                  backgroundColor: isLoaded ? colors.primary : colors.card,
                },
                isLoaded ? glowShadow(colors.primary, 18) : undefined,
              ]}
              onPress={isLoaded ? handlePauseResume : handleSpeak}
              disabled={isLoadingAudio}
              activeOpacity={0.85}
            >
              {isLoadingAudio ? (
                <ActivityIndicator color={isLoaded ? "#000" : colors.primary} size="small" />
              ) : isLoaded ? (
                <>
                  <Feather name={isPlaying ? "pause" : "play"} size={18} color="#000" />
                  <Text style={[styles.playBtnText, { color: "#000" }]}>
                    {isPlaying ? "Pause" : "Resume"}
                  </Text>
                </>
              ) : (
                <>
                  <Feather name="play" size={18} color={colors.mutedForeground} />
                  <Text style={[styles.playBtnText, { color: colors.mutedForeground }]}>Listen</Text>
                </>
              )}
            </TouchableOpacity>

            {isLoaded && (
              <TouchableOpacity
                style={[styles.controlBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                onPress={handleStop}
                activeOpacity={0.75}
              >
                <Feather name="square" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            )}

            <View style={[styles.voiceInfoBadge, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <Feather name="mic" size={11} color={colors.mutedForeground} />
              <Text style={[styles.voiceInfoText, { color: colors.mutedForeground }]}>
                {selectedVoice} · {selectedSpeed}x
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 12, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  topBarTitle: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1, textAlign: "center", marginHorizontal: 8 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 4, gap: 16 },
  meta: { gap: 8 },
  docTitle: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.4, lineHeight: 28 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  progressBar: { height: 3, borderRadius: 2, overflow: "hidden", marginTop: -8 },
  progressFill: { height: "100%", borderRadius: 2 },
  bodyText: { fontSize: 16, fontFamily: "Inter_400Regular", lineHeight: 26, letterSpacing: 0.1 },
  playerBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingTop: 14, paddingHorizontal: 16, borderTopWidth: 1,
  },
  controls: { flexDirection: "row", alignItems: "center", gap: 10, paddingBottom: 4 },
  controlBtn: {
    width: 44, height: 44, borderRadius: 12, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  playBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, height: 48, borderRadius: 24, borderWidth: 1,
  },
  playBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  voiceInfoBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
  },
  voiceInfoText: { fontSize: 11, fontFamily: "Inter_500Medium", textTransform: "capitalize" },
  voicePanel: { gap: 6, paddingBottom: 4 },
  panelLabel: { fontSize: 11, fontFamily: "Inter_500Medium", textTransform: "uppercase", letterSpacing: 0.8 },
  voiceChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  voiceChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  voiceChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  closePanelBtn: {
    alignSelf: "center", paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginTop: 4,
  },
});
