import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, X } from 'lucide-react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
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

const GRID_PADDING = Spacing.lg;
const GRID_GAP = 10;
const CHAPTER_MIN = 56;
const BOOK_MIN = 100;

export function BiblePicker({
  visible,
  current,
  onClose,
  onSelect,
}: BiblePickerProps) {
  const Colors = useColors();
  const styles = useStyles();
  const [testament, setTestament] = useState<'old' | 'new'>(
    current.book > OLD_TESTAMENT_COUNT ? 'new' : 'old',
  );
  const [pickedBook, setPickedBook] = useState<BibleBook | null>(null);
  const [gridWidth, setGridWidth] = useState(0);

  // 화면 너비에 맞춰 칸 수와 칸 크기를 정한다 (기기·iPad 시트 크기에 따라 자동)
  const usable = Math.max(0, gridWidth - GRID_PADDING * 2);
  const columnsFor = (minCell: number) =>
    Math.max(1, Math.floor((usable + GRID_GAP) / (minCell + GRID_GAP)));
  const cellWidthFor = (columns: number) =>
    Math.floor((usable - GRID_GAP * (columns - 1)) / columns);
  const chapterCell = cellWidthFor(columnsFor(CHAPTER_MIN));
  const bookCell = cellWidthFor(columnsFor(BOOK_MIN));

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

        <ScrollView
          onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
          contentContainerStyle={styles.grid}
        >
          {gridWidth > 0 && (pickedBook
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
                      styles.cell,
                      { width: chapterCell, height: Math.min(chapterCell, 54) },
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
                      styles.cell,
                      { width: bookCell, height: 52 },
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
              }))}
          <Text style={styles.attribution}>{BIBLE_ATTRIBUTION}</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((Colors) => ({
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
    fontSize: 17,
    fontWeight: '600',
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
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: GRID_PADDING,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    gap: GRID_GAP,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  cellCurrent: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  cellPressed: {
    opacity: 0.6,
  },
  cellText: {
    fontSize: 15,
    lineHeight: 20,
    color: Colors.textPrimary,
    fontWeight: '500',
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  cellTextCurrent: {
    color: Colors.textOnPrimary,
    fontWeight: '600',
  },
  attribution: {
    width: '100%',
    marginTop: Spacing.lg,
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
}));
