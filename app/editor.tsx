import React, { useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { useDiary } from '@/context/DiaryContext';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { DiaryEntry } from '@/services/storage';
import { formatKoreanDate, getKSTDateString } from '@/utils/date';

interface EditorFormProps {
  existingEntry: DiaryEntry | null;
  targetDate: string;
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
  const paramDate = typeof params.date === 'string' ? params.date : undefined;
  const paramPresetVerse =
    typeof params.presetVerse === 'string' ? params.presetVerse : undefined;

  // 작성 중 자정이 지나도 처음 연 날짜를 유지한다.
  const [targetDate] = useState(() => paramDate || getKSTDateString());

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  if (isLoading || loadFailed) {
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
          {isLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <LoadErrorCard onRetry={() => void refresh()} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  // 같은 날짜 중복 생성 방지: id 또는 날짜로 기존 일기 조회
  const existingEntry =
    entries.find((e) =>
      paramId ? e.id === paramId : e.date === targetDate,
    ) ?? null;

  return (
    <EditorForm
      existingEntry={existingEntry}
      targetDate={targetDate}
      presetVerse={paramPresetVerse}
      onClose={handleClose}
    />
  );
}

function EditorForm({
  existingEntry,
  targetDate,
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

  const [verse, setVerse] = useState<string>(
    () => presetVerse || existingEntry?.verse || '',
  );
  const [content, setContent] = useState<string>(
    () => existingEntry?.content || '',
  );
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
      if (await removeEntry(existingEntry.id)) {
        onClose();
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
            {isEditMode ? '신앙일기 수정' : '오늘의 신앙일기'}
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
                {isEditMode ? '수정 중' : '새 열매'}
              </Text>
            </View>
          </View>

          {/* 에러 안내 배너 */}
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMessage}</Text>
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
                  : '열매 맺고 저장하기'}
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
    lineHeight: 22,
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
