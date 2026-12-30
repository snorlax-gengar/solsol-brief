import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  useLocalSearchParams,
  useNavigation,
  usePreventRemove,
  useRouter,
} from 'expo-router';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  VERSE_FONT,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { formatVerse, getRandomVerse } from '@/constants/verses';
import { LoadErrorCard } from '@/components/LoadErrorCard';
import { FRUIT_WORDS } from '@/components/FruitShape';
import { useDiary } from '@/context/DiaryContext';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { Draft, loadDraft, saveDraft } from '@/services/draft';
import { DiaryEntry } from '@/services/storage';
import { getSeason } from '@/utils/season';
import { formatKoreanDate, getKSTDateString } from '@/utils/date';
import { isValidDateString } from '@/utils/validDate';

interface EditorFormProps {
  existingEntry: DiaryEntry | null;
  targetDate: string;
  draft: Draft | null;
  presetVerse?: string;
  onClose: () => void;
}

/**
 * 위젯이나 알림에서 바로 열리면 일기 목록이 아직 없을 수 있다.
 * 그 상태로 작성 화면을 띄우면 오늘 일기가 빈 내용으로 덮어써질 수 있으므로
 * 목록을 모두 불러온 뒤에만 폼을 보여준다.
 */
export default function EditorScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    date?: string;
    presetVerse?: string;
  }>();

  const { entries, isLoading, loadFailed, refresh } = useDiary();

  const paramId = typeof params.id === 'string' ? params.id : undefined;
  // 링크로 들어온 날짜는 실제로 있는 오늘까지의 날짜만 받는다.
  const paramDate =
    isValidDateString(params.date) && params.date <= getKSTDateString()
      ? params.date
      : undefined;
  const paramPresetVerse =
    typeof params.presetVerse === 'string' ? params.presetVerse : undefined;

  // 처음 연 일기를 끝까지 붙잡는다. 작성 중에 자정이 지나거나 알림을 눌러 화면 값이 바뀌어도
  // 쓰던 글이 다른 날짜에 저장되면 안 된다.
  const [opened] = useState(() => ({
    id: paramId,
    date: paramDate || getKSTDateString(),
    presetVerse: paramPresetVerse,
  }));

  // 쓰다 만 글이 있으면 먼저 읽고 폼을 연다.
  const [loaded, setLoaded] = useState<{ date: string; draft: Draft | null } | null>(null);

  const found = isLoading || loadFailed
    ? null
    : (entries.find((e) => (opened.id ? e.id === opened.id : e.date === opened.date)) ??
      (loaded ? entries.find((e) => e.date === loaded.date) : undefined) ??
      null);
  const draftDate = isLoading || loadFailed ? null : (found?.date ?? opened.date);
  // 한 번 연 폼은 삭제 등으로 목록이 바뀌어도 닫힐 때까지 유지한다.
  const ready = loaded !== null;
  useEffect(() => {
    if (!draftDate || ready) return;
    let cancelled = false;
    loadDraft(draftDate).then((draft) => {
      if (!cancelled) setLoaded({ date: draftDate, draft });
    });
    return () => {
      cancelled = true;
    };
  }, [draftDate, ready]);

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (isLoading || loadFailed || !ready) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable
            onPress={handleClose}
            hitSlop={10}
            style={styles.backButton}
            accessibilityLabel="뒤로 가기"
          >
            <ChevronDown size={20} color={Colors.textPrimary} />
            <Text style={styles.backText}>닫기</Text>
          </Pressable>
        </View>
        <View style={styles.statusBox}>
          {isLoading || !loadFailed ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <LoadErrorCard onRetry={() => void refresh()} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // 같은 날짜 중복 생성 방지: id 또는 날짜로 찾은 기존 일기를 넘긴다.
  return (
    <EditorForm
      existingEntry={found}
      draft={loaded.draft}
      targetDate={loaded.date}
      presetVerse={opened.presetVerse}
      onClose={handleClose}
    />
  );
}

function EditorForm({
  existingEntry,
  targetDate,
  draft,
  presetVerse,
  onClose,
}: EditorFormProps) {
  const Colors = useColors();
  const styles = useStyles();
  const { saveEntry, removeEntry } = useDiary();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  // 아래 안전 영역은 이미 비워져 있으므로 키보드가 그보다 높은 만큼만 올린다.
  const keyboardOffset = Math.max(0, keyboardHeight - insets.bottom);

  const effectiveDate = existingEntry?.date ?? targetDate;
  const isEditMode = existingEntry !== null;

  const savedVerse = existingEntry?.verse ?? '';
  const savedContent = existingEntry?.content ?? '';
  // 열 때의 저장본 수정 시각. 임시 글이 어느 저장본을 보고 쓴 것인지 남긴다.
  const [openedUpdatedAt] = useState(() => existingEntry?.updatedAt);
  // 그 뒤에 저장본이 바뀐 임시 글(다른 기기에서 수정 등)은 바로 덮어 열지 않고 물어본다.
  const [isStale] = useState(
    () =>
      draft !== null &&
      existingEntry !== null &&
      draft.baseUpdatedAt !== existingEntry.updatedAt,
  );
  const activeDraft = isStale ? null : draft;
  const [oldDraft, setOldDraft] = useState<Draft | null>(() =>
    isStale &&
    draft &&
    (draft.verse.trim() !== savedVerse.trim() || draft.content.trim() !== savedContent.trim())
      ? draft
      : null,
  );
  const initialVerse = activeDraft?.verse ?? savedVerse;

  const [verse, setVerse] = useState<string>(() => initialVerse || presetVerse || '');
  const [content, setContent] = useState<string>(() => activeDraft?.content ?? savedContent);
  // 이미 성구가 있으면 고른 말씀으로 말없이 바꾸지 않고 물어본다.
  const [offeredVerse, setOfferedVerse] = useState<string | null>(() =>
    presetVerse && initialVerse && !initialVerse.includes(presetVerse) ? presetVerse : null,
  );
  const [showDraftNotice, setShowDraftNotice] = useState(activeDraft !== null);
  /** 저장·삭제·닫기를 확정한 뒤에는 다시 묻거나 임시 저장하지 않는다 */
  const [isDone, setIsDone] = useState(false);
  const doneRef = useRef(false);
  const navigation = useNavigation();

  const today = getKSTDateString();
  const words = FRUIT_WORDS[getSeason()];
  // 열 때의 내용을 기준으로 삼아, 동기화로 저장본이 바뀌어도 '작성 중'으로 보지 않는다.
  const [base] = useState(() => ({
    verse: (savedVerse || presetVerse || '').trim(),
    content: savedContent.trim(),
  }));
  const isDirty = verse.trim() !== base.verse || content.trim() !== base.content;

  // 앱이 꺼지거나 화면이 닫혀도 글이 남도록 잠시 멈출 때마다 임시 저장한다.
  useEffect(() => {
    // 예전 글을 어떻게 할지 고르기 전에는 지우지 않는다.
    if (doneRef.current || (oldDraft && !isDirty)) return;
    const timer = setTimeout(() => {
      if (!doneRef.current) {
        void saveDraft(
          effectiveDate,
          isDirty ? { verse, content, baseUpdatedAt: openedUpdatedAt } : null,
        );
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [verse, content, isDirty, effectiveDate, oldDraft, openedUpdatedAt]);

  const finish = () => {
    doneRef.current = true;
    setIsDone(true);
  };

  // 화면을 아래로 밀거나 뒤로 가도 같은 확인을 거친다.
  usePreventRemove(isDirty && !isDone, ({ data }) => {
    if (doneRef.current) {
      navigation.dispatch(data.action);
      return;
    }
    const leave = async (keep: boolean) => {
      doneRef.current = true;
      const ok = await saveDraft(
        effectiveDate,
        keep ? { verse, content, baseUpdatedAt: openedUpdatedAt } : null,
      );
      if (!ok && keep) {
        doneRef.current = false;
        Alert.alert('임시 저장 실패', '글을 저장하지 못했어요. 화면을 그대로 둘게요.');
        return;
      }
      setIsDone(true);
      navigation.dispatch(data.action);
    };
    if (Platform.OS === 'web') {
      void leave(true);
      return;
    }
    Alert.alert('작성 중인 글이 있어요', '아직 저장하지 않았어요.', [
      { text: '계속 쓰기', style: 'cancel' },
      { text: '임시 저장하고 닫기', onPress: () => void leave(true) },
      { text: '지우고 닫기', style: 'destructive', onPress: () => void leave(false) },
    ]);
  });

  const discardDraft = () => {
    // 고른 말씀을 가지고 들어왔으면 그 말씀은 남긴다.
    setVerse(savedVerse || presetVerse || '');
    setContent(savedContent);
    setOfferedVerse(
      presetVerse && savedVerse && !savedVerse.includes(presetVerse) ? presetVerse : null,
    );
    setShowDraftNotice(false);
    void saveDraft(effectiveDate, null);
  };
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleInsertRandomVerse = () => {
    const random = getRandomVerse();
    setVerse(formatVerse(random));
    setErrorMessage(null);
  };

  const handleSave = async () => {
    const trimmedVerse = verse.trim();
    const trimmedContent = content.trim();

    if (!trimmedVerse) {
      const msg =
        '묵상 성구를 입력하거나 상단의 [오늘의 랜덤 성구 담기] 버튼을 눌러주세요.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('묵상 성구를 담아주세요', msg);
      }
      return;
    }

    if (!trimmedContent) {
      const msg = '오늘 하루의 감사와 묵상 내용을 한 줄 이상 남겨주세요.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('신앙일기를 작성해 주세요', msg);
      }
      return;
    }

    setErrorMessage(null);
    setIsSaving(true);

    try {
      await saveEntry({
        id: existingEntry?.id,
        date: effectiveDate,
        verse: trimmedVerse,
        content: trimmedContent,
      });
      finish();
      await saveDraft(effectiveDate, null);
      onClose();
    } catch (error) {
      console.warn('[editor] Failed to save diary:', error);
      setErrorMessage('저장 중 문제가 발생했어요. 다시 시도해 주세요.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!existingEntry) return;

    const performDelete = async () => {
      finish();
      if (await removeEntry(existingEntry.id)) {
        onClose();
      } else {
        doneRef.current = false;
        setIsDone(false);
      }
    };

    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('이 신앙일기를 정말 삭제할까요? 삭제 후에는 되돌릴 수 없습니다.')
          : true;
      if (confirmed) {
        void performDelete();
      }
      return;
    }

    Alert.alert(
      '신앙일기 삭제',
      '이 신앙일기를 정말 삭제할까요? 삭제 후에는 되돌릴 수 없습니다.',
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
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={[styles.flex, { paddingBottom: keyboardOffset }]}>
        {/* 상단 네비게이션 바 */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            style={styles.backButton}
            accessibilityLabel="뒤로 가기"
          >
            <ChevronDown size={20} color={Colors.textPrimary} />
            <Text style={styles.backText}>닫기</Text>
          </Pressable>

          <Text style={styles.headerTitle}>
            {isEditMode
              ? '신앙일기 수정'
              : effectiveDate === today
                ? '오늘의 신앙일기'
                : '지난 날의 신앙일기'}
          </Text>

          {isEditMode ? (
            <Pressable
              onPress={handleDelete}
              hitSlop={10}
              style={styles.headerDeleteBtn}
              accessibilityLabel="일기 삭제"
            >
              <Trash2 size={18} color={Colors.danger} />
            </Pressable>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 날짜 헤더 */}
          <View style={styles.dateCard}>
            <View style={styles.dateLeft}>
              <Calendar size={16} color={Colors.primary} />
              <Text style={styles.dateText}>
                {formatKoreanDate(effectiveDate)}
              </Text>
            </View>
            <View
              style={[
                styles.modeBadge,
                isEditMode ? styles.modeBadgeEdit : styles.modeBadgeNew,
              ]}
            >
              <Text
                style={[
                  styles.modeBadgeText,
                  isEditMode
                    ? styles.modeBadgeTextEdit
                    : styles.modeBadgeTextNew,
                ]}
              >
                {isEditMode ? '수정 중' : `새 ${words.name}`}
              </Text>
            </View>
          </View>

          {/* 에러 안내 배너 */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {showDraftNotice && (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>저장하지 않았던 글을 불러왔어요.</Text>
              <View style={styles.noticeActions}>
                <Pressable onPress={() => setShowDraftNotice(false)} style={styles.randomBtn}>
                  <Text style={styles.randomBtnText}>이어 쓰기</Text>
                </Pressable>
                <Pressable onPress={discardDraft} style={styles.randomBtn}>
                  <Text style={styles.randomBtnText}>임시 글 버리기</Text>
                </Pressable>
              </View>
            </View>
          )}

          {oldDraft && (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>
                저장하지 않았던 예전 글이 있어요. 지금 보이는 것은 저장된 일기예요.
              </Text>
              <Text style={styles.noticeVerse} numberOfLines={3}>
                {oldDraft.content}
              </Text>
              <View style={styles.noticeActions}>
                <Pressable
                  onPress={() => {
                    setVerse(oldDraft.verse);
                    setContent(oldDraft.content);
                    setOldDraft(null);
                    setOfferedVerse(null);
                  }}
                  style={styles.randomBtn}
                >
                  <Text style={styles.randomBtnText}>예전 글로 바꾸기</Text>
                </Pressable>
                <Pressable onPress={() => setOldDraft(null)} style={styles.randomBtn}>
                  <Text style={styles.randomBtnText}>예전 글 버리기</Text>
                </Pressable>
              </View>
            </View>
          )}

          {offeredVerse && (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeText}>이미 담은 성구가 있어요. 고른 말씀을 어떻게 할까요?</Text>
              <Text style={styles.noticeVerse}>{offeredVerse}</Text>
              <View style={styles.noticeActions}>
                <Pressable
                  onPress={() => {
                    setVerse(offeredVerse);
                    setOfferedVerse(null);
                  }}
                  style={styles.randomBtn}
                >
                  <Text style={styles.randomBtnText}>바꾸기</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setVerse((prev) => `${prev.trim()}\n${offeredVerse}`);
                    setOfferedVerse(null);
                  }}
                  style={styles.randomBtn}
                >
                  <Text style={styles.randomBtnText}>아래에 더하기</Text>
                </Pressable>
                <Pressable onPress={() => setOfferedVerse(null)} style={styles.randomBtn}>
                  <Text style={styles.randomBtnText}>그대로 두기</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* 묵상 성구 입력란 */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <BookOpen size={16} color={Colors.primaryDark} />
                <Text style={styles.sectionTitle}>묵상 성구</Text>
              </View>

              <Pressable
                onPress={handleInsertRandomVerse}
                style={({ pressed }) => [
                  styles.randomBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Sparkles size={13} color={Colors.primaryDark} />
                <Text style={styles.randomBtnText}>오늘의 랜덤 성구 담기</Text>
              </Pressable>
            </View>

            <TextInput
              value={verse}
              onChangeText={(text) => {
                setVerse(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="예: 시편 23:1 - 여호와는 나의 목자시니 내가 부족함이 없으리로다"
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.verseInput}
            />
          </View>

          {/* 일기 본문 입력란 */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>나의 묵상과 감사</Text>
              <Text style={styles.charCount}>{content.trim().length}자</Text>
            </View>

            <TextInput
              value={content}
              onChangeText={(text) => {
                setContent(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="오늘 마음을 울린 말씀이나 감사한 일, 하나님께 올려드리고 싶은 기도를 자유롭게 적어보세요."
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.contentInput}
            />
          </View>
        </ScrollView>

        {/* 하단 저장 / 삭제 액션 */}
        <View style={styles.footer}>
          {isEditMode && (
            <Pressable
              onPress={handleDelete}
              style={({ pressed }) => [
                styles.footerDeleteBtn,
                pressed && styles.pressed,
              ]}
            >
              <Trash2 size={17} color={Colors.danger} />
              <Text style={styles.footerDeleteText}>삭제</Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.saveButton,
              isSaving && styles.saveButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Check size={18} color={Colors.textOnPrimary} />
            <Text style={styles.saveButtonText}>
              {isSaving
                ? '저장하는 중...'
                : isEditMode
                  ? '수정 내용 저장하기'
                  : `저장하고 ${words.name} 더하기`}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  statusBox: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    backgroundColor: Colors.background,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceSubtle,
  },
  backText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  // 양쪽 버튼 너비가 달라도 제목이 가운데에 오도록 겹쳐 놓는다.
  headerTitle: {
    ...Typography.subtitle,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing.md + 8,
    textAlign: 'center',
    pointerEvents: 'none',
  },
  headerDeleteBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    backgroundColor: Colors.dangerSoft,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    ...Shadows.soft,
  },
  dateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  modeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  modeBadgeNew: {
    backgroundColor: Colors.accentCoralSoft,
  },
  modeBadgeEdit: {
    backgroundColor: Colors.primarySoft,
  },
  modeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modeBadgeTextNew: {
    color: Colors.accentCoralDark,
  },
  modeBadgeTextEdit: {
    color: Colors.primaryDark,
  },
  errorBanner: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: Colors.danger,
  },
  noticeCard: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  noticeText: {
    fontSize: 13,
    color: Colors.textPrimary,
  },
  noticeVerse: {
    fontFamily: VERSE_FONT,
    fontSize: 14,
    lineHeight: 22,
    color: Colors.textSecondary,
  },
  noticeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  sectionCard: {
    gap: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  randomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  randomBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  verseInput: {
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    fontFamily: VERSE_FONT,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.md,
    padding: Spacing.md,
    minHeight: 84,
    fontSize: 15,
    lineHeight: 24,
    color: Colors.textPrimary,
  },
  charCount: {
    ...Typography.caption,
  },
  contentInput: {
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    minHeight: 190,
    fontSize: 15,
    lineHeight: 24,
    color: Colors.textPrimary,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    backgroundColor: Colors.surface,
  },
  footerDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
  },
  footerDeleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.danger,
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    ...Shadows.soft,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textOnPrimary,
  },
  pressed: {
    opacity: 0.84,
  },
}));
