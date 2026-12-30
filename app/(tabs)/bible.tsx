import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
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
  PenLine,
  X,
} from 'lucide-react-native';
import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { getKSTDateString } from '@/utils/date';
import { ChapterPage } from '@/components/bible/ChapterPage';
import { BiblePicker } from '@/components/bible/BiblePicker';
import {
  ALL_CHAPTERS,
  BIBLE_FONT_SIZES,
  ChapterRef,
  chapterIndexOf,
  getBook,
  getPassage,
  loadBibleSettings,
  saveBibleFontSize,
  saveBiblePosition,
} from '@/services/bible';

interface Selection {
  index: number;
  verses: number[];
}

const NO_SELECTION: number[] = [];

export default function BibleScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { entries, showToast } = useDiary();
  const listRef = useRef<FlatList<ChapterRef>>(null);

  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [initialIndex, setInitialIndex] = useState(0);
  const [fontSize, setFontSize] = useState<number>(17);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);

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

  const current = ALL_CHAPTERS[index];
  const book = getBook(current.book);

  const goTo = useCallback((nextIndex: number, animated: boolean) => {
    const clamped = Math.min(Math.max(0, nextIndex), ALL_CHAPTERS.length - 1);
    listRef.current?.scrollToIndex({ index: clamped, animated });
    setIndex(clamped);
    setSelection(null);
    saveBiblePosition(ALL_CHAPTERS[clamped]);
  }, []);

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
        bottomInset={selection ? 130 : 0}
        onNavigate={handleNavigate}
      />
    ),
    [width, fontSize, selection, handleToggleVerse, handleNavigate],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<ChapterRef> | null | undefined, i: number) => ({
      length: width,
      offset: width * i,
      index: i,
    }),
    [width],
  );

  const unit = book.code === 'PSA' ? '편' : '장';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => goTo(index - 1, true)}
          disabled={index === 0}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="이전 장"
          style={[styles.arrowButton, index === 0 && styles.disabled]}
        >
          <ChevronLeft size={22} color={Colors.primary} />
        </Pressable>

        <Pressable
          onPress={() => setPickerVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`${book.name} ${current.chapter}${unit}, 다른 장 고르기`}
          style={({ pressed }) => [
            styles.titleButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.titleText} numberOfLines={1}>
            {book.name} {current.chapter}
            {unit}
          </Text>
          <ChevronDown size={18} color={Colors.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => goTo(index + 1, true)}
          disabled={index === ALL_CHAPTERS.length - 1}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="다음 장"
          style={[
            styles.arrowButton,
            index === ALL_CHAPTERS.length - 1 && styles.disabled,
          ]}
        >
          <ChevronRight size={22} color={Colors.primary} />
        </Pressable>

        <View style={styles.fontButtons}>
          <Pressable
            onPress={() => changeFontSize(-1)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="글자 작게"
            style={styles.iconButton}
          >
            <AArrowDown size={20} color={Colors.textSecondary} />
          </Pressable>
          <Pressable
            onPress={() => changeFontSize(1)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="글자 크게"
            style={styles.iconButton}
          >
            <AArrowUp size={20} color={Colors.textSecondary} />
          </Pressable>
        </View>
      </View>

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
          <Text style={styles.actionRef} numberOfLines={1}>
            {passage.reference}
          </Text>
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
            <Pressable
              onPress={() => setSelection(null)}
              accessibilityRole="button"
              accessibilityLabel="선택 해제"
              style={({ pressed }) => [
                styles.secondaryAction,
                pressed && styles.pressed,
              ]}
            >
              <X size={18} color={Colors.textSecondary} />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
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
  disabled: {
    opacity: 0.3,
  },
  titleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 40,
    borderRadius: Radius.md,
  },
  titleText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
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
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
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
    fontWeight: '700',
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
});
