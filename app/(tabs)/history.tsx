import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  Calendar,
  ChevronRight,
  Flame,
  PenLine,
  RotateCcw,
  Sparkles,
  Trees,
} from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { DiaryEntry } from '@/services/storage';
import { calculateStreak, formatKoreanDate, getKSTDateString } from '@/utils/date';
import { getTreeStageInfo } from '@/utils/tree';

export default function HistoryScreen() {
  const router = useRouter();
  const { entries, snapshot, seedSamples, resetAll } = useDiary();

  const streak = useMemo(
    () => calculateStreak(entries.map((e) => e.date)),
    [entries],
  );
  const stageInfo = useMemo(
    () => getTreeStageInfo(snapshot.totalFruits),
    [snapshot.totalFruits],
  );

  const handleOpenEntry = (entry: DiaryEntry) => {
    router.push({
      pathname: '/editor',
      params: { id: entry.id },
    });
  };

  const handleSeedSamples = async () => {
    await seedSamples(5);
  };

  const handleResetAll = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('저장된 모든 신앙일기를 초기화할까요?')
          : true;
      if (confirmed) {
        void resetAll();
      }
      return;
    }

    Alert.alert(
      '전체 초기화',
      '저장된 모든 신앙일기와 나무 성장 기록을 초기화할까요?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '초기화',
          style: 'destructive',
          onPress: () => void resetAll(),
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: DiaryEntry }) => (
    <Pressable
      onPress={() => handleOpenEntry(item)}
      style={({ pressed }) => [styles.entryCard, pressed && styles.cardPressed]}
    >
      <View style={styles.entryHeader}>
        <View style={styles.entryDateRow}>
          <View style={styles.fruitIndicator} />
          <Calendar size={14} color={Colors.primary} />
          <Text style={styles.entryDate}>{formatKoreanDate(item.date)}</Text>
        </View>
        <ChevronRight size={17} color={Colors.textMuted} />
      </View>

      <View style={styles.verseBadge}>
        <BookOpen size={13} color={Colors.primaryDark} />
        <Text style={styles.verseSummary} numberOfLines={1}>
          {item.verse}
        </Text>
      </View>

      <Text style={styles.entryPreview} numberOfLines={2}>
        {item.content}
      </Text>
    </Pressable>
  );

  const ListHeader = (
    <View style={styles.headerSection}>
      <Text style={styles.screenTitle}>기록 모아보기</Text>
      <Text style={styles.screenSubtitle}>
        하루하루 쌓인 묵상이 믿음의 열매가 되었어요
      </Text>

      {/* 요약 통계 카드 */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.accentCoralSoft }]}>
            <Sparkles size={16} color={Colors.accentCoralDark} />
          </View>
          <Text style={styles.statValue}>{snapshot.totalFruits}개</Text>
          <Text style={styles.statLabel}>총 누적 열매</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.accentGoldSoft }]}>
            <Flame size={16} color={Colors.accentGoldDark} />
          </View>
          <Text style={styles.statValue}>{streak}일</Text>
          <Text style={styles.statLabel}>연속 작성</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: Colors.primarySoft }]}>
            <Trees size={16} color={Colors.primaryDark} />
          </View>
          <Text style={styles.statValue}>Lv.{stageInfo.stage}</Text>
          <Text style={styles.statLabel} numberOfLines={1}>
            {stageInfo.name}
          </Text>
        </View>
      </View>
    </View>
  );

  const ListEmpty = (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>아직 기록된 신앙일기가 없어요</Text>
      <Text style={styles.emptySubtitle}>
        오늘의 묵상 한 소절을 남기고 첫 열매를 맺어보세요.
      </Text>
      <Pressable
        onPress={() =>
          router.push({
            pathname: '/editor',
            params: { date: getKSTDateString() },
          })
        }
        style={({ pressed }) => [styles.emptyBtn, pressed && styles.cardPressed]}
      >
        <PenLine size={15} color={Colors.textOnPrimary} />
        <Text style={styles.emptyBtnText}>첫 신앙일기 쓰기</Text>
      </Pressable>
    </View>
  );

  // 샘플 채우기·전체 초기화는 개발 중에만 보인다. 출시 빌드에서는 숨긴다.
  const ListFooter = __DEV__ ? (
    <View style={styles.devToolsCard}>
      <Text style={styles.devToolsLabel}>
        프로토타입 테스트 도구 (나무 1~5단계 성장 체험)
      </Text>
      <View style={styles.devToolsRow}>
        <Pressable
          onPress={handleSeedSamples}
          style={({ pressed }) => [
            styles.devSeedBtn,
            pressed && styles.cardPressed,
          ]}
        >
          <Sparkles size={13} color={Colors.primaryDark} />
          <Text style={styles.devSeedText}>샘플 일기 5개 채우기</Text>
        </Pressable>

        <Pressable
          onPress={handleResetAll}
          style={({ pressed }) => [
            styles.devResetBtn,
            pressed && styles.cardPressed,
          ]}
        >
          <RotateCcw size={13} color={Colors.danger} />
          <Text style={styles.devResetText}>전체 초기화</Text>
        </Pressable>
      </View>
    </View>
  ) : undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  headerSection: {
    marginBottom: Spacing.xs,
  },
  screenTitle: {
    ...Typography.heroTitle,
    marginBottom: 4,
  },
  screenSubtitle: {
    ...Typography.bodySecondary,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: 5,
    ...Shadows.soft,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  entryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md + 2,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: Spacing.sm + 2,
    ...Shadows.card,
  },
  cardPressed: {
    opacity: 0.85,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fruitIndicator: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentCoral,
  },
  entryDate: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  verseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceWarm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
  },
  verseSummary: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  entryPreview: {
    ...Typography.bodySecondary,
    color: Colors.textPrimary,
    lineHeight: 21,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    gap: Spacing.sm,
    ...Shadows.soft,
  },
  emptyTitle: {
    ...Typography.subtitle,
  },
  emptySubtitle: {
    ...Typography.bodySecondary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radius.md,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textOnPrimary,
  },
  devToolsCard: {
    marginTop: Spacing.md,
    backgroundColor: Colors.surfaceSubtle,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm + 2,
  },
  devToolsLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  devToolsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  devSeedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  devSeedText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  devResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: Colors.dangerSoft,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  devResetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.danger,
  },
});
