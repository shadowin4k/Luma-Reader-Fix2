import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  FlatList,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { useColors } from "@/hooks/useColors";
import { useReader, type ScanHistoryItem } from "@/context/ReaderContext";
import ParticleBackground from "@/components/ParticleBackground";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function HistoryCard({
  item,
  colors,
  onPress,
  onDelete,
}: {
  item: ScanHistoryItem;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.cardTop}>
        <View style={[styles.cardIconWrap, { backgroundColor: `${colors.primary}22` }]}>
          <Feather name="file-text" size={16} color={colors.primary} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={1}>
            {item.title || "Untitled"}
          </Text>
          <Text style={[styles.cardMeta, { color: colors.mutedForeground }]}>
            {item.wordCount} words · {item.language} · {formatDate(item.createdAt)}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.deleteBtn, { backgroundColor: `${colors.destructive}18` }]}
          onPress={onDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="trash-2" size={14} color={colors.destructive} />
        </TouchableOpacity>
      </View>
      <Text style={[styles.cardPreview, { color: colors.mutedForeground }]} numberOfLines={2}>
        {item.text}
      </Text>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { history, removeFromHistory, clearHistory, settings } = useReader();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handlePress = useCallback((item: ScanHistoryItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/reader",
      params: {
        id: item.id,
        text: item.text,
        title: item.title,
        language: item.language,
        wordCount: item.wordCount.toString(),
        voice: settings.voice,
        speed: settings.speed.toString(),
      },
    });
  }, [router, settings]);

  const handleDelete = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    removeFromHistory(id);
  }, [removeFromHistory]);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      "Clear History",
      "Remove all scanned documents from history?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            clearHistory();
          },
        },
      ]
    );
  }, [clearHistory]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ParticleBackground />

      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>History</Text>
          {history.length > 0 && (
            <TouchableOpacity
              style={[styles.clearBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
              onPress={handleClearAll}
              activeOpacity={0.7}
            >
              <Feather name="trash" size={14} color={colors.destructive} />
              <Text style={[styles.clearBtnText, { color: colors.destructive }]}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={[styles.headerDivider, { backgroundColor: colors.primary }]} />
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: bottomPad + 100 },
          history.length === 0 && styles.emptyContent,
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <HistoryCard
            item={item}
            colors={colors}
            onPress={() => handlePress(item)}
            onDelete={() => handleDelete(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIconWrap, { backgroundColor: `${colors.primary}15` }]}>
              <Feather name="clock" size={32} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No history yet</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              Scanned documents will appear here
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  headerContent: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  headerDivider: { height: 2, width: 32, borderRadius: 1, opacity: 0.7 },
  clearBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10, borderWidth: 1,
  },
  clearBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  listContent: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  emptyContent: { flex: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 8 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  cardMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  deleteBtn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  cardPreview: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyIconWrap: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
