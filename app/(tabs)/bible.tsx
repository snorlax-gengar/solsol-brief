import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import {
  AArrowDown,
  AArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  PenLine,
  X,
} from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { getKSTDateString } from '@/utils/date';
import { ChapterPage } from '@/components/bible/ChapterPage';
import { BiblePicker } from '@/components/bible/BiblePicker';
import { ChapterStrip } from '@/components/bible/ChapterStrip';
import {
  ALL_CHAPTERS,
  BIBLE_BOOKS,
  BIBLE_FONT_SIZES,
  ChapterRef,
  chapterIndexOf,
  getBook,
  getPassage,
  loadBibleSettings,
  saveBibleFontSize,
  saveBiblePosition,
} from '@/services/bible';
import {
  HIGHLIGHT_COLOR_KEYS,
  HIGHLIGHT_COLORS,
  HighlightColor,
  HighlightMap,
  highlightKey,
  loadHighlights,
} from '@/services/bibleHighlights';

interface Selection {
  index: number;
  verses: number[];
}

const NO_SELECTION: number[] = [];

export default function BibleScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const fillKey = useColorScheme() === 'dark' ? 'darkFill' : 'fill';
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { entries, showToast, markVerses } = useDiary();
  const listRef = useRef<FlatList<ChapterRef>>(null);

  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [initialIndex, setInitialIndex] = useState(0);
  const [fontSize, setFontSize] = useState<number>(17);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [highlights, setHighlights] = useState<HighlightMap>({});

  useEffect(() => {
    let cancelled = false;
    loadBibleSettings().then((settings) => {
      if (cancelled) return;
      const start = chapterIndexOf(settings.position);
      setInitialIndex(start);
      setIndex(start);
      setFontSize(settings.fontSize);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 백업에서 형광펜이 들어올 수 있으므로 일기를 다시 읽을 때 함께 읽는다.
  useEffect(() => {
    let cancelled = false;
    loadHighlights().then((map) => {
      if (!cancelled && map) setHighlights(map);
    });
    return () => {
      cancelled = true;
    };
  }, [entries]);

  const current = ALL_CHAPTERS[index];
  const book = getBook(current.book);

  const goTo = useCallback((nextIndex: number, animated: boolean) => {
    const clamped = Math.min(Math.max(0, nextIndex), ALL_CHAPTERS.length - 1);
    listRef.current?.scrollToIndex({ index: clamped, animated });
    setIndex(clamped);
    setSelection(null);
    saveBiblePosition(ALL_CHAPTERS[clamped]);
  }, []);

  const goToBook = useCallback(
    (bookNumber: number) => {
      if (bookNumber < 1 || bookNumber > BIBLE_BOOKS.length) return;
      goTo(chapterIndexOf({ book: bookNumber, chapter: 1 }), false);
    },
    [goTo],
  );

  const handleHighlight = async (color: HighlightColor | null) => {
    if (!selection) return;
    const { index: chapterIndex, verses } = selection;
    setSelection(null);
    const next = await markVerses(ALL_CHAPTERS[chapterIndex], verses, color);
    if (next) setHighlights(next);
  };

  const handleNavigate = useCallback(
    (nextIndex: number) => goTo(nextIndex, true),
    [goTo],
  );

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(e.nativeEvent.contentOffset.x / width);
      if (next === index || next < 0 || next >= ALL_CHAPTERS.length) return;
      setIndex(next);
      setSelection(null);
      saveBiblePosition(ALL_CHAPTERS[next]);
    },
    [index, width],
  );

  const handleToggleVerse = useCallback((ref: ChapterRef, verse: number) => {
    const refIndex = chapterIndexOf(ref);
    setSelection((prev) => {
      if (!prev || prev.index !== refIndex) {
        return { index: refIndex, verses: [verse] };
      }
      const verses = prev.verses.includes(verse)
        ? prev.verses.filter((v) => v !== verse)
        : [...prev.verses, verse];
      return verses.length ? { index: refIndex, verses } : null;
    });
  }, []);

  const changeFontSize = (dir: 1 | -1) => {
    const pos = BIBLE_FONT_SIZES.indexOf(
      fontSize as (typeof BIBLE_FONT_SIZES)[number],
    );
    if (pos < 0) return;
    const next =
      BIBLE_FONT_SIZES[
        Math.min(Math.max(0, pos + dir), BIBLE_FONT_SIZES.length - 1)
      ];
    if (next === fontSize) return;
    setFontSize(next);
    saveBibleFontSize(next);
  };

  const passage = useMemo(
    () =>
      selection
        ? getPassage(ALL_CHAPTERS[selection.index], selection.verses)
        : null,
    [selection],
  );

  const handleCopy = async () => {
    if (!passage) return;
    await Clipboard.setStringAsync(
      `${passage.text}\n(${passage.reference}, 개역한글)`,
    );
    setSelection(null);
    showToast('말씀을 복사했어요.');
  };

  const handleWriteDiary = () => {
    if (!passage) return;
    const presetVerse = `${passage.reference} - ${passage.text}`;
    const todayDate = getKSTDateString();
    const todayEntry = entries.find((e) => e.date === todayDate);
    setSelection(null);
    router.push({
      pathname: '/editor',
      params: todayEntry
        ? { id: todayEntry.id, presetVerse }
        : { date: todayDate, presetVerse },
    });
  };

  const renderItem = useCallback(
    ({ item, index: itemIndex }: { item: ChapterRef; index: number }) => (
      <ChapterPage
        chapterRef={item}
        width={width}
        fontSize={fontSize}
        selected={
          selection && selection.index === itemIndex
            ? selection.verses
            : NO_SELECTION
        }
        onToggleVerse={handleToggleVerse}
        bottomInset={selection ? 200 : 0}
        onNavigate={handleNavigate}
        highlights={highlights}
      />
    ),
    [width, fontSize, selection, handleToggleVerse, handleNavigate, highlights],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<ChapterRef> | null | undefined, i: number) => ({
      length: width,
      offset: width * i,
      index: i,
    }),
    [width],
  );

  const bookChapterStart = chapterIndexOf({ book: current.book, chapter: 1 });
  const fontPos = BIBLE_FONT_SIZES.indexOf(
    fontSize as (typeof BIBLE_FONT_SIZES)[number],
  );
  const canShrink = fontPos > 0;
  const canGrow = fontPos < BIBLE_FONT_SIZES.length - 1;
  const selectedColors = selection
    ? selection.verses.map(
        (v) => highlights[highlightKey(ALL_CHAPTERS[selection.index], v)],
      )
    : [];
  const hasHighlight = selectedColors.some(Boolean);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 1줄: 권 이동 + 글자 크기 */}
      <View style={styles.bookRow}>
        <Pressable
          onPress={() => goToBook(current.book - 1)}
          disabled={current.book === 1}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="이전 권"
          style={[styles.arrowButton, current.book === 1 && styles.hidden]}
        >
          <ChevronLeft size={20} color={Colors.primary} />
        </Pressable>

        <Pressable
          onPress={() => setPickerVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`${book.name}, 다른 권 고르기`}
          style={({ pressed }) => [styles.bookButton, pressed && styles.pressed]}
        >
          <Text style={styles.bookText} numberOfLines={1}>
            {book.name}
          </Text>
          <ChevronDown size={18} color={Colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => goToBook(current.book + 1)}
          disabled={current.book === BIBLE_BOOKS.length}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="다음 권"
          style={[
            styles.arrowButton,
            current.book === BIBLE_BOOKS.length && styles.hidden,
          ]}
        >
          <ChevronRight size={20} color={Colors.primary} />
        </Pressable>

        <View style={styles.spacer} />

        {/* 최소·최대에 닿으면 버튼을 숨긴다 (자리는 유지해 흔들리지 않게) */}
        <View style={styles.fontButtons}>
          {canShrink ? (
            <Pressable
              onPress={() => changeFontSize(-1)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="글자 작게"
              style={styles.iconButton}
            >
              <AArrowDown size={20} color={Colors.textSecondary} />
            </Pressable>
          ) : (
            <View style={styles.iconButton} />
          )}
          {canGrow ? (
            <Pressable
              onPress={() => changeFontSize(1)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="글자 크게"
              style={styles.iconButton}
            >
              <AArrowUp size={20} color={Colors.textSecondary} />
            </Pressable>
          ) : (
            <View style={styles.iconButton} />
          )}
        </View>
      </View>

      {/* 2줄: 이 권의 장 목록 */}
      <ChapterStrip
        count={book.chapters.length}
        current={current.chapter}
        unit={book.code === 'PSA' ? '편' : '장'}
        onSelect={(chapter) => goTo(bookChapterStart + chapter - 1, false)}
      />

      {ready ? (
        <FlatList
          ref={listRef}
          data={ALL_CHAPTERS}
          keyExtractor={(item) => `${item.book}-${item.chapter}`}
          renderItem={renderItem}
          extraData={selection}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          getItemLayout={getItemLayout}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          onMomentumScrollEnd={handleMomentumEnd}
        />
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      )}

      {passage && (
        <View style={styles.actionBar}>
          <View style={styles.actionHeader}>
            <Text style={styles.actionRef} numberOfLines={1}>
              {passage.reference}
            </Text>
            <Pressable
              onPress={() => setSelection(null)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="선택 해제"
            >
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.colorRow}>
            {HIGHLIGHT_COLOR_KEYS.map((key) => {
              const active =
                selectedColors.length > 0 &&
                selectedColors.every((c) => c === key);
              return (
                <Pressable
                  key={key}
                  onPress={() => handleHighlight(key)}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={`${HIGHLIGHT_COLORS[key].label} 형광펜`}
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.colorDot,
                    { backgroundColor: HIGHLIGHT_COLORS[key][fillKey] },
                    active && {
                      borderColor: HIGHLIGHT_COLORS[key].dot,
                      borderWidth: 3,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.colorDotInner,
                      { backgroundColor: HIGHLIGHT_COLORS[key].dot },
                    ]}
                  />
                </Pressable>
              );
            })}
            {hasHighlight && (
              <Pressable
                onPress={() => handleHighlight(null)}
                accessibilityRole="button"
                accessibilityLabel="형광펜 지우기"
                style={({ pressed }) => [
                  styles.eraseButton,
                  pressed && styles.pressed,
                ]}
              >
                <Eraser size={16} color={Colors.textSecondary} />
                <Text style={styles.eraseText}>지우기</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={handleWriteDiary}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryAction,
                pressed && styles.pressed,
              ]}
            >
              <PenLine size={16} color={Colors.textOnPrimary} />
              <Text style={styles.primaryActionText}>이 말씀으로 일기 쓰기</Text>
            </Pressable>
            <Pressable
              onPress={handleCopy}
              accessibilityRole="button"
              accessibilityLabel="말씀 복사"
              style={({ pressed }) => [
                styles.secondaryAction,
                pressed && styles.pressed,
              ]}
            >
              <Copy size={18} color={Colors.primary} />
            </Pressable>
          </View>
        </View>
      )}

      <BiblePicker
        visible={pickerVisible}
        current={current}
        onClose={() => setPickerVisible(false)}
        onSelect={(ref) => {
          setPickerVisible(false);
          goTo(chapterIndexOf(ref), false);
        }}
      />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) => ({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  bookRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
    paddingBottom: 4,
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: Radius.md,
    flexShrink: 1,
  },
  bookText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  spacer: {
    flex: 1,
  },
  hidden: {
    opacity: 0,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  colorDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  eraseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    height: 36,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceSubtle,
  },
  eraseText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    backgroundColor: Colors.primarySoft,
    marginHorizontal: 2,
  },
  fontButtons: {
    flexDirection: 'row',
  },
  pressed: {
    opacity: 0.6,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBar: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.floating,
  },
  actionRef: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  primaryActionText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textOnPrimary,
  },
  secondaryAction: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
}));
