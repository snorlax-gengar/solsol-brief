import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Flame,
  PenLine,
  RotateCcw,
  Sparkles,
  Trees,
} from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { DiaryEntry } from '@/services/storage';
import { calculateStreak, formatKoreanDate, getKSTDateString } from '@/utils/date';
import { getTreeStageInfo } from '@/utils/tree';
import { usePullRefresh } from '@/hooks/usePullRefresh';

export default function HistoryScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { entries, snapshot, seedSamples, resetAll } = useDiary();

  const { refreshing, onRefresh } = usePullRefresh();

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

  // 최신순 목록에서 달이 바뀌는 첫 카드 위에 '2026년 12월'을 붙인다 (표시만)
  const renderItem = ({ item, index }: { item: DiaryEntry; index: number }) => {
    const month = item.date.slice(0, 7);
    const startsMonth =
      index === 0 || entries[index - 1].date.slice(0, 7) !== month;
    const [year, monthNumber] = month.split('-').map(Number);
    const dayLabel = formatKoreanDate(item.date).replace(/^.*?월 /, '');

    return (
      <View style={styles.entryBlock}>
        {startsMonth && (
          <Text style={styles.monthLabel}>
            {year}년 {monthNumber}월
          </Text>
        )}
        <Pressable
          onPress={() => handleOpenEntry(item)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.entryCard,
            pressed && styles.cardPressed,
          ]}
        >
          <Text style={styles.entryDate}>{dayLabel}</Text>
          <Text style={styles.entryPreview} numberOfLines={2}>
            {item.content}
          </Text>
          <Text style={styles.verseSummary} numberOfLines={1}>
            {item.verse}
          </Text>
        </Pressable>
      </View>
    );
  };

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
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {stageInfo.name}
          </Text>
          <Text style={styles.statLabel}>나무 단계</Text>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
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
    lineHeight: 24,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  entryBlock: {
    gap: Spacing.sm,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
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
  entryDate: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  verseSummary: {
    fontSize: 13,
    color: Colors.primary,
    marginTop: 8,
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
    fontSize: 15,
    fontWeight: '500',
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
    fontSize: 12,
    fontWeight: '500',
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
    fontWeight: '500',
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
    fontWeight: '500',
    color: Colors.danger,
  },
}));
