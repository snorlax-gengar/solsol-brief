import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  BIBLE_ATTRIBUTION,
  BIBLE_BOOKS,
  BibleBook,
  ChapterRef,
  OLD_TESTAMENT_COUNT,
} from '@/services/bible';

interface BiblePickerProps {
  visible: boolean;
  current: ChapterRef;
  onClose: () => void;
  onSelect: (ref: ChapterRef) => void;
}

export function BiblePicker({
  visible,
  current,
  onClose,
  onSelect,
}: BiblePickerProps) {
  const [testament, setTestament] = useState<'old' | 'new'>(
    current.book > OLD_TESTAMENT_COUNT ? 'new' : 'old',
  );
  const [pickedBook, setPickedBook] = useState<BibleBook | null>(null);

  const handleClose = () => {
    setPickedBook(null);
    onClose();
  };

  const handleShow = () => {
    setTestament(current.book > OLD_TESTAMENT_COUNT ? 'new' : 'old');
    setPickedBook(null);
  };

  const books =
    testament === 'old'
      ? BIBLE_BOOKS.slice(0, OLD_TESTAMENT_COUNT)
      : BIBLE_BOOKS.slice(OLD_TESTAMENT_COUNT);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
      onShow={handleShow}
    >
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          {pickedBook ? (
            <Pressable
              onPress={() => setPickedBook(null)}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="책 목록으로"
              style={styles.headerButton}
            >
              <ChevronLeft size={24} color={Colors.textPrimary} />
            </Pressable>
          ) : (
            <View style={styles.headerButton} />
          )}
          <Text style={styles.headerTitle}>
            {pickedBook ? pickedBook.name : '성경 선택'}
          </Text>
          <Pressable
            onPress={handleClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="닫기"
            style={styles.headerButton}
          >
            <X size={24} color={Colors.textPrimary} />
          </Pressable>
        </View>

        {!pickedBook && (
          <View style={styles.segment}>
            {(['old', 'new'] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setTestament(t)}
                accessibilityRole="tab"
                accessibilityState={{ selected: testament === t }}
                style={[
                  styles.segmentItem,
                  testament === t && styles.segmentItemActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    testament === t && styles.segmentTextActive,
                  ]}
                >
                  {t === 'old' ? '구약' : '신약'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <ScrollView contentContainerStyle={styles.grid}>
          {pickedBook
            ? pickedBook.chapters.map((_, i) => {
                const chapter = i + 1;
                const isCurrent =
                  pickedBook.book === current.book &&
                  chapter === current.chapter;
                return (
                  <Pressable
                    key={chapter}
                    onPress={() => {
                      onSelect({ book: pickedBook.book, chapter });
                      setPickedBook(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${pickedBook.name} ${chapter}장`}
                    style={({ pressed }) => [
                      styles.chapterCell,
                      isCurrent && styles.cellCurrent,
                      pressed && styles.cellPressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.cellText,
                        isCurrent && styles.cellTextCurrent,
                      ]}
                    >
                      {chapter}
                    </Text>
                  </Pressable>
                );
              })
            : books.map((book) => {
                const isCurrent = book.book === current.book;
                return (
                  <Pressable
                    key={book.book}
                    onPress={() => {
                      if (book.chapters.length === 1) {
                        onSelect({ book: book.book, chapter: 1 });
                      } else {
                        setPickedBook(book);
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.bookCell,
                      isCurrent && styles.cellCurrent,
                      pressed && styles.cellPressed,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[
                        styles.cellText,
                        isCurrent && styles.cellTextCurrent,
                      ]}
                    >
                      {book.name}
                    </Text>
                  </Pressable>
                );
              })}
          <Text style={styles.attribution}>{BIBLE_ATTRIBUTION}</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  segment: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    padding: 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSubtle,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: Radius.sm,
  },
  segmentItemActive: {
    backgroundColor: Colors.surface,
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: 8,
  },
  bookCell: {
    width: '31.5%',
    paddingVertical: 13,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  chapterCell: {
    width: '18.5%',
    aspectRatio: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  cellCurrent: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primaryLight,
  },
  cellPressed: {
    opacity: 0.6,
  },
  cellText: {
    fontSize: 15,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  cellTextCurrent: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  attribution: {
    width: '100%',
    marginTop: Spacing.lg,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
