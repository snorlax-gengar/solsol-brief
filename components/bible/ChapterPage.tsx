import React, { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  BIBLE_ATTRIBUTION,
  ChapterRef,
  getBook,
  getChapterVerses,
} from '@/services/bible';

interface ChapterPageProps {
  chapterRef: ChapterRef;
  width: number;
  fontSize: number;
  /** 이 장에서 선택된 절 번호들. 다른 장이면 빈 배열 */
  selected: number[];
  onToggleVerse: (ref: ChapterRef, verse: number) => void;
  bottomInset: number;
}

function ChapterPageInner({
  chapterRef,
  width,
  fontSize,
  selected,
  onToggleVerse,
  bottomInset,
}: ChapterPageProps) {
  const verses = getChapterVerses(chapterRef);
  const book = getBook(chapterRef.book);
  const lineHeight = Math.round(fontSize * 1.7);
  const isPsalm = book.code === 'PSA';

  return (
    <View style={{ width }}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomInset + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.chapterTitle}>
          {book.name} {chapterRef.chapter}
          {isPsalm ? '편' : '장'}
        </Text>

        {verses.map((text, i) => {
          const verse = i + 1;
          const isSelected = selected.includes(verse);
          return (
            <Pressable
              key={verse}
              onPress={() => onToggleVerse(chapterRef, verse)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${verse}절 ${text}`}
              style={[styles.verseRow, isSelected && styles.verseSelected]}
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
                  isSelected && styles.verseTextSelected,
                ]}
              >
                {text}
              </Text>
            </Pressable>
          );
        })}

        <Text style={styles.attribution}>{BIBLE_ATTRIBUTION}</Text>
      </ScrollView>
    </View>
  );
}

export const ChapterPage = memo(ChapterPageInner);

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  chapterTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    marginLeft: 4,
  },
  verseRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRadius: Radius.sm,
  },
  verseSelected: {
    backgroundColor: Colors.primarySoft,
  },
  verseNumber: {
    width: 30,
    color: Colors.primary,
    fontWeight: '700',
    textAlign: 'right',
    marginRight: 10,
  },
  verseText: {
    flex: 1,
    color: Colors.textPrimary,
  },
  verseTextSelected: {
    color: Colors.primaryDark,
  },
  attribution: {
    marginTop: Spacing.xl,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
