import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useReader } from "@/context/ReaderContext";
import ParticleBackground from "@/components/ParticleBackground";
import BlurScrollView from "@/components/BlurScrollView";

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

async function imageToBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1] ?? "";
      const mimeType = blob.type || "image/jpeg";
      resolve({ base64, mimeType });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function ScanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { addToHistory, settings } = useReader();

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera access is required to scan books and documents.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCapturedImage(result.assets[0].uri);
    }
  }, []);

  const handleLibrary = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Photo library access is required to select images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.6,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCapturedImage(result.assets[0].uri);
    }
  }, []);

  const handleScan = useCallback(async () => {
    if (!capturedImage) return;
    setIsProcessing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { base64, mimeType } = await imageToBase64(capturedImage);
      const response = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/reader/scan`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageBase64: base64, mimeType }),
        }
      );
      if (!response.ok) throw new Error("Scan failed");
      const result = await response.json() as {
        id: string; text: string; wordCount: number; language: string;
        title: string; createdAt: string;
      };
      addToHistory(result);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({
        pathname: "/reader",
        params: {
          id: result.id,
          text: result.text,
          title: result.title,
          language: result.language,
          wordCount: result.wordCount.toString(),
          voice: settings.voice,
          speed: settings.speed.toString(),
        },
      });
      setCapturedImage(null);
    } catch {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Scan failed", "Could not extract text from this image. Please try again with a clearer photo.");
    } finally {
      setIsProcessing(false);
    }
  }, [capturedImage, addToHistory, router, settings]);

  const handleRetake = useCallback(() => {
    setCapturedImage(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ParticleBackground />

      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.foreground }, textGlow(colors.foreground, 10)]}>
              Luma Reader
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
              Point, snap, listen
            </Text>
          </View>
          <View style={[styles.headerIcon, { borderColor: colors.border, backgroundColor: colors.card }, glowShadow(colors.foreground, 8)]}>
            <Feather name="book-open" size={22} color={colors.primary} />
          </View>
        </View>
        <View style={[styles.headerDivider, { backgroundColor: colors.primary }, glowShadow(colors.primary, 6)]} />
      </View>

      <BlurScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomPad + 100 },
        ]}
      >
        {capturedImage ? (
          <View style={styles.imageSection}>
            <View style={[styles.imageWrapper, { borderColor: colors.border }]}>
              <Image source={{ uri: capturedImage }} style={styles.previewImage} resizeMode="cover" />
              {isProcessing && (
                <View style={[styles.processingOverlay, { backgroundColor: "rgba(15,15,15,0.8)" }]}>
                  <ActivityIndicator color={colors.primary} size="large" />
                  <Text style={[styles.processingText, { color: colors.foreground }]}>
                    Extracting text…
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.imageActions}>
              <TouchableOpacity
                style={[styles.retakeBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                onPress={handleRetake}
                disabled={isProcessing}
                activeOpacity={0.7}
              >
                <Feather name="rotate-ccw" size={18} color={colors.mutedForeground} />
                <Text style={[styles.retakeBtnText, { color: colors.mutedForeground }]}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.scanBtn, { backgroundColor: colors.primary }, glowShadow(colors.primary, 16)]}
                onPress={handleScan}
                disabled={isProcessing}
                activeOpacity={0.85}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#000" size="small" />
                ) : (
                  <>
                    <Feather name="cpu" size={18} color="#000" />
                    <Text style={[styles.scanBtnText, { color: "#000" }]}>Extract & Read</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <View style={[styles.cameraCard, { backgroundColor: colors.card, borderColor: colors.border }, glowShadow(colors.foreground, 6)]}>
              <View style={[styles.cameraIconWrap, { backgroundColor: `${colors.primary}18` }, glowShadow(colors.primary, 18)]}>
                <Feather name="camera" size={42} color={colors.primary} />
              </View>
              <Text style={[styles.cameraPrompt, { color: colors.foreground }]}>
                Scan any text
              </Text>
              <Text style={[styles.cameraSubPrompt, { color: colors.mutedForeground }]}>
                Books, documents, signs, menus — Luma extracts and reads it aloud for you
              </Text>
              <TouchableOpacity
                style={[styles.bigCameraBtn, { backgroundColor: colors.primary }, glowShadow(colors.primary, 20)]}
                onPress={handleCamera}
                activeOpacity={0.85}
              >
                <Feather name="camera" size={20} color="#000" />
                <Text style={[styles.bigCameraBtnText, { color: "#000" }]}>Open Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.libraryBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
                onPress={handleLibrary}
                activeOpacity={0.7}
              >
                <Feather name="image" size={18} color={colors.mutedForeground} />
                <Text style={[styles.libraryBtnText, { color: colors.mutedForeground }]}>
                  Choose from Library
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.featuresRow}>
              {[
                { icon: "zap" as const, label: "AI OCR", desc: "Powered by GPT Vision" },
                { icon: "volume-2" as const, label: "TTS", desc: "6 AI voices" },
                { icon: "globe" as const, label: "Multilingual", desc: "Any language" },
              ].map((f) => (
                <View
                  key={f.label}
                  style={[styles.featureCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <Feather name={f.icon} size={18} color={colors.accent} />
                  <Text style={[styles.featureLabel, { color: colors.foreground }]}>{f.label}</Text>
                  <Text style={[styles.featureDesc, { color: colors.mutedForeground }]}>{f.desc}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </BlurScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  headerIcon: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  headerDivider: { height: 2, width: 32, borderRadius: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 8 },
  cameraCard: {
    borderRadius: 20, borderWidth: 1, padding: 28, alignItems: "center",
    marginBottom: 16, gap: 10,
  },
  cameraIconWrap: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  cameraPrompt: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.4 },
  cameraSubPrompt: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20, marginBottom: 8 },
  bigCameraBtn: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14,
    paddingHorizontal: 32, borderRadius: 30, width: "100%", justifyContent: "center",
  },
  bigCameraBtnText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  libraryBtn: {
    flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12,
    paddingHorizontal: 24, borderRadius: 30, borderWidth: 1, width: "100%", justifyContent: "center",
  },
  libraryBtnText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  featuresRow: { flexDirection: "row", gap: 10 },
  featureCard: {
    flex: 1, borderRadius: 14, borderWidth: 1, padding: 14, gap: 4, alignItems: "flex-start",
  },
  featureLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  featureDesc: { fontSize: 11, fontFamily: "Inter_400Regular" },
  imageSection: { gap: 14 },
  imageWrapper: { borderRadius: 20, borderWidth: 1, overflow: "hidden", aspectRatio: 4 / 3 },
  previewImage: { width: "100%", height: "100%" },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", gap: 12,
  },
  processingText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  imageActions: { flexDirection: "row", gap: 12 },
  retakeBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 13, borderRadius: 16, borderWidth: 1,
  },
  retakeBtnText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  scanBtn: {
    flex: 2, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 13, borderRadius: 16,
  },
  scanBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
