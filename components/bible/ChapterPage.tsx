import React, { memo } from 'react';
import { Pressable, ScrollView, Text, View, useColorScheme } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  Radius,
  Spacing,
  VERSE_FONT,
  useColors,
  makeStyles,
} from '@/constants/theme';
import {
  ALL_CHAPTERS,
  BIBLE_ATTRIBUTION,
  ChapterRef,
  chapterIndexOf,
  getBook,
  getChapterVerses,
} from '@/services/bible';
import {
  HIGHLIGHT_COLORS,
  HighlightMap,
  highlightKey,
} from '@/services/bibleHighlights';

function chapterLabel(ref: ChapterRef): string {
  const book = getBook(ref.book);
  return `${book.name} ${ref.chapter}${book.code === 'PSA' ? '편' : '장'}`;
}

interface ChapterPageProps {
  chapterRef: ChapterRef;
  width: number;
  fontSize: number;
  /** 이 장에서 선택된 절 번호들. 다른 장이면 빈 배열 */
  selected: number[];
  onToggleVerse: (ref: ChapterRef, verse: number) => void;
  bottomInset: number;
  /** 앞뒤 장으로 이동 (전체 장 목록의 위치) */
  onNavigate: (index: number) => void;
  highlights: HighlightMap;
}

function ChapterPageInner({
  chapterRef,
  width,
  fontSize,
  selected,
  onToggleVerse,
  bottomInset,
  onNavigate,
  highlights,
}: ChapterPageProps) {
  const Colors = useColors();
  const styles = useStyles();
  const fillKey = useColorScheme() === 'dark' ? 'darkFill' : 'fill';
  const index = chapterIndexOf(chapterRef);
  const prev = index > 0 ? ALL_CHAPTERS[index - 1] : null;
  const next = index < ALL_CHAPTERS.length - 1 ? ALL_CHAPTERS[index + 1] : null;
  const nextIsNewBook = !!next && next.book !== chapterRef.book;
  const prevIsNewBook = !!prev && prev.book !== chapterRef.book;
  const verses = getChapterVerses(chapterRef);
  const lineHeight = Math.round(fontSize * 1.7);

  return (
    <View style={{ width }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomInset + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {verses.map((text, i) => {
          const verse = i + 1;
          const isSelected = selected.includes(verse);
          const color = highlights[highlightKey(chapterRef, verse)];
          return (
            <Pressable
              key={verse}
              onPress={() => onToggleVerse(chapterRef, verse)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${verse}절 ${text}`}
              style={[
                styles.verseRow,
                color && { backgroundColor: HIGHLIGHT_COLORS[color][fillKey] },
                isSelected && styles.verseSelected,
                isSelected && color && { backgroundColor: HIGHLIGHT_COLORS[color][fillKey] },
              ]}
            >
              <Text
                style={[
                  styles.verseNumber,
                  { fontSize: Math.max(11, fontSize - 5), lineHeight },
                ]}
              >
                {verse}
              </Text>
              <Text
                style={[
                  styles.verseText,
                  { fontSize, lineHeight },
                ]}
              >
                {text}
              </Text>
            </Pressable>
          );
        })}

        <View style={styles.navRow}>
          {prev ? (
            <Pressable
              onPress={() => onNavigate(index - 1)}
              accessibilityRole="button"
              accessibilityLabel={`이전: ${chapterLabel(prev)}`}
              style={({ pressed }) => [
                styles.navButton,
                styles.navPrev,
                pressed && styles.navPressed,
              ]}
            >
              <ChevronLeft size={18} color={Colors.textSecondary} />
              <Text style={styles.navPrevText} numberOfLines={1}>
                {prevIsNewBook ? '이전 권' : '이전'}
              </Text>
            </Pressable>
          ) : null}
          {next ? (
            <Pressable
              onPress={() => onNavigate(index + 1)}
              accessibilityRole="button"
              accessibilityLabel={`다음: ${chapterLabel(next)}`}
              style={({ pressed }) => [
                styles.navButton,
                styles.navNext,
                pressed && styles.navPressed,
              ]}
            >
              <Text style={styles.navNextText} numberOfLines={1}>
                {nextIsNewBook
                  ? `다음 권 · ${getBook(next.book).name}`
                  : `다음 · ${chapterLabel(next)}`}
              </Text>
              <ChevronRight size={18} color={Colors.textOnPrimary} />
            </Pressable>
          ) : null}
        </View>
        <Text style={styles.swipeHint}>좌우로 밀어서 넘길 수도 있어요</Text>

        <Text style={styles.attribution}>{BIBLE_ATTRIBUTION}</Text>
      </ScrollView>
    </View>
  );
}

export const ChapterPage = memo(ChapterPageInner);

const useStyles = makeStyles((Colors) => ({
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  verseRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingRight: 8,
    borderRadius: Radius.sm,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    marginVertical: 1,
  },
  verseSelected: {
    borderLeftColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  verseNumber: {
    width: 24,
    color: Colors.primary,
    fontWeight: '600',
    textAlign: 'right',
    marginRight: 9,
  },
  verseText: {
    fontFamily: VERSE_FONT,
    flex: 1,
    color: Colors.textPrimary,
  },
  navRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
  navButton: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
  },
  navPrev: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  navNext: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  navPressed: {
    opacity: 0.7,
  },
  navPrevText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  navNextText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textOnPrimary,
  },
  swipeHint: {
    marginTop: Spacing.sm,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  attribution: {
    marginTop: Spacing.lg,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
}));
