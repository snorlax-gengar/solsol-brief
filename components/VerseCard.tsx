import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { BookOpen, PenLine, RefreshCw } from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { BibleVerse } from '@/constants/verses';

interface VerseCardProps {
  verse: BibleVerse;
  onRefresh: () => void;
  onWriteWithVerse: (verse: BibleVerse) => void;
}

export function VerseCard({
  verse,
  onRefresh,
  onWriteWithVerse,
}: VerseCardProps) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBadge}>
            <BookOpen size={15} color={Colors.primary} />
          </View>
          <Text style={styles.label}>오늘의 묵상 성구</Text>
        </View>

        <Pressable
          onPress={onRefresh}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="다른 성구 보기"
          style={({ pressed }) => [
            styles.refreshButton,
            pressed && styles.refreshPressed,
          ]}
        >
          <RefreshCw size={15} color={Colors.textSecondary} />
          <Text style={styles.refreshText}>다른 말씀</Text>
        </Pressable>
      </View>

      <Text style={styles.verseText}>“{verse.text}”</Text>
      <Text style={styles.reference}>{verse.reference}</Text>

      <Pressable
        onPress={() => onWriteWithVerse(verse)}
        style={({ pressed }) => [
          styles.ctaButton,
          pressed && styles.ctaPressed,
        ]}
      >
        <PenLine size={15} color={Colors.primaryDark} />
        <Text style={styles.ctaText}>이 말씀으로 일기 쓰기</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadows.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBadge: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...Typography.caption,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceSubtle,
  },
  refreshPressed: {
    opacity: 0.7,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  verseText: {
    ...Typography.verse,
    marginBottom: Spacing.sm,
  },
  reference: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md + 2,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.primarySoft,
    paddingVertical: 11,
    borderRadius: Radius.md,
  },
  ctaPressed: {
    opacity: 0.82,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
}));
