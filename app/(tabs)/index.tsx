import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2, Edit3, PenLine, Settings, Sparkles } from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { BibleVerse, formatVerse, getRandomVerse } from '@/constants/verses';
import { useDiary } from '@/context/DiaryContext';
import { DiaryEntry } from '@/services/storage';
import { getKSTDateString } from '@/utils/date';
import { TreeCanvas } from '@/components/TreeCanvas';
import { VerseCard } from '@/components/VerseCard';
import { DiaryPreviewModal } from '@/components/DiaryPreviewModal';
import { LoadErrorCard } from '@/components/LoadErrorCard';
import { RestoreBanner } from '@/components/RestoreBanner';
import { WidgetPreview } from '@/components/WidgetPreview';

export default function HomeScreen() {
  const router = useRouter();
  const {
    entries,
    snapshot,
    isLoading,
    loadFailed,
    recentFruitId,
    refresh,
    removeEntry,
    cloudStatus,
  } = useDiary();

  const isLookingForBackup =
    !isLoading &&
    !loadFailed &&
    entries.length === 0 &&
    cloudStatus.state === 'checking';

  const [currentVerse, setCurrentVerse] = useState<BibleVerse>(() =>
    getRandomVerse(),
  );
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);

  const todayDate = getKSTDateString();
  const todayEntry = useMemo(
    () => entries.find((e) => e.date === todayDate) ?? null,
    [entries, todayDate],
  );

  const handleRefreshVerse = () => {
    setCurrentVerse((prev) => getRandomVerse(prev.id));
  };

  const handleWriteWithVerse = (verse: BibleVerse) => {
    const formatted = formatVerse(verse);
    if (todayEntry) {
      router.push({
        pathname: '/editor',
        params: { id: todayEntry.id, presetVerse: formatted },
      });
    } else {
      router.push({
        pathname: '/editor',
        params: { date: todayDate, presetVerse: formatted },
      });
    }
  };

  const handleMainAction = () => {
    if (todayEntry) {
      router.push({
        pathname: '/editor',
        params: { id: todayEntry.id },
      });
    } else {
      router.push({
        pathname: '/editor',
        params: { date: todayDate },
      });
    }
  };

  const handleEditFromModal = (entry: DiaryEntry) => {
    setSelectedEntry(null);
    router.push({
      pathname: '/editor',
      params: { id: entry.id },
    });
  };

  const handleDeleteFromModal = (entry: DiaryEntry) => {
    const performDelete = async () => {
      setSelectedEntry(null);
      await removeEntry(entry.id);
    };

    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('이 신앙일기를 정말 삭제할까요? 나무의 열매도 함께 줄어듭니다.')
          : true;
      if (confirmed) {
        void performDelete();
      }
      return;
    }

    Alert.alert(
      '신앙일기 삭제',
      '이 신앙일기를 정말 삭제할까요? 나무의 열매도 함께 줄어듭니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => void performDelete(),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 상단 상태 바 */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brandSub}>나의 신앙일기</Text>
            <View style={styles.titleRow}>
              <Text style={styles.brandTitle}>솔솔믿음</Text>
              <View style={styles.dayPill}>
                <Text style={styles.dayPillText}>
                  성장일기 D+{snapshot.daysSinceStart}일
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadge,
                snapshot.hasWrittenToday
                  ? styles.statusBadgeDone
                  : styles.statusBadgePending,
              ]}
            >
              {snapshot.hasWrittenToday ? (
                <>
                  <CheckCircle2 size={14} color={Colors.primaryDark} />
                  <Text style={styles.statusTextDone}>오늘의 묵상 완료</Text>
                </>
              ) : (
                <>
                  <Sparkles size={14} color={Colors.accentCoralDark} />
                  <Text style={styles.statusTextPending}>오늘의 열매를 맺어보세요</Text>
                </>
              )}
            </View>
            <Pressable
              onPress={() => router.push('/settings')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="설정"
            >
              <Settings size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {isLookingForBackup && <RestoreBanner />}

        {/* 중앙 나무 & 열매 캔버스 */}
        <View style={styles.treeCard}>
          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.loadingText}>믿음의 나무를 불러오는 중...</Text>
            </View>
          ) : loadFailed ? (
            <LoadErrorCard onRetry={() => void refresh()} />
          ) : (
            <TreeCanvas
              entries={entries}
              highlightedEntryId={recentFruitId}
              onSelectEntry={(entry) => setSelectedEntry(entry)}
            />
          )}
        </View>

        {/* 하단 랜덤 묵상 성구 카드 */}
        <VerseCard
          verse={currentVerse}
          onRefresh={handleRefreshVerse}
          onWriteWithVerse={handleWriteWithVerse}
        />

        {/* Phase 2 위젯 미리보기 */}
        <WidgetPreview entries={entries} snapshot={snapshot} />
      </ScrollView>

      {/* 하단 고정 메인 액션 버튼 */}
      <View style={styles.bottomActionWrap}>
        <Pressable
          onPress={handleMainAction}
          style={({ pressed }) => [
            styles.mainButton,
            todayEntry && styles.mainButtonSecondary,
            pressed && styles.mainButtonPressed,
          ]}
        >
          {todayEntry ? (
            <>
              <Edit3 size={18} color={Colors.primaryDark} />
              <Text style={styles.mainButtonSecondaryText}>
                오늘의 일기 보기 / 수정
              </Text>
            </>
          ) : (
            <>
              <PenLine size={18} color={Colors.textOnPrimary} />
              <Text style={styles.mainButtonText}>오늘의 신앙일기 쓰기</Text>
            </>
          )}
        </Pressable>
      </View>

      {/* 열매 클릭 시 상세 바텀시트 모달 */}
      <DiaryPreviewModal
        entry={selectedEntry}
        visible={selectedEntry !== null}
        onClose={() => setSelectedEntry(null)}
        onEdit={handleEditFromModal}
        onDelete={handleDeleteFromModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 108,
    gap: Spacing.md + 2,
  },
  topBar: {
    gap: Spacing.sm + 2,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  brandTitle: {
    ...Typography.heroTitle,
  },
  dayPill: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  statusBadgeDone: {
    backgroundColor: Colors.primarySoft,
  },
  statusBadgePending: {
    backgroundColor: Colors.accentCoralSoft,
  },
  statusTextDone: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  statusTextPending: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accentCoralDark,
  },
  treeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadows.card,
  },
  loadingBox: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  loadingText: {
    ...Typography.caption,
  },
  bottomActionWrap: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: Spacing.md,
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: Radius.lg,
    ...Shadows.floating,
  },
  mainButtonSecondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  mainButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  mainButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textOnPrimary,
  },
  mainButtonSecondaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
});
