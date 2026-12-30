import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { BookOpen, Calendar, Edit3, Trash2, X } from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  VERSE_FONT,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { DiaryEntry } from '@/services/storage';
import { formatKoreanDate } from '@/utils/date';

interface DiaryPreviewModalProps {
  entry: DiaryEntry | null;
  visible: boolean;
  onClose: () => void;
  onEdit: (entry: DiaryEntry) => void;
  onDelete: (entry: DiaryEntry) => void;
}

export function DiaryPreviewModal({
  entry,
  visible,
  onClose,
  onEdit,
  onDelete,
}: DiaryPreviewModalProps) {
  const Colors = useColors();
  const styles = useStyles();
  if (!entry) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTouchable} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.dateRow}>
              <View style={styles.fruitDot} />
              <Calendar size={15} color={Colors.primary} />
              <Text style={styles.dateText}>{formatKoreanDate(entry.date)}</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={styles.closeBtn}
              accessibilityLabel="닫기"
            >
              <X size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.verseBox}>
              <View style={styles.verseLabelRow}>
                <BookOpen size={14} color={Colors.primaryDark} />
                <Text style={styles.verseLabel}>묵상 성구</Text>
              </View>
              <Text style={styles.verseText}>{entry.verse}</Text>
            </View>

            <View style={styles.contentBox}>
              <Text style={styles.contentLabel}>나의 신앙일기</Text>
              <Text style={styles.contentText}>{entry.content}</Text>
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Pressable
              onPress={() => onDelete(entry)}
              style={({ pressed }) => [
                styles.deleteButton,
                pressed && styles.pressed,
              ]}
            >
              <Trash2 size={16} color={Colors.danger} />
              <Text style={styles.deleteText}>삭제</Text>
            </Pressable>

            <Pressable
              onPress={() => onEdit(entry)}
              style={({ pressed }) => [
                styles.editButton,
                pressed && styles.pressed,
              ]}
            >
              <Edit3 size={16} color={Colors.textOnPrimary} />
              <Text style={styles.editText}>수정하기</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(34, 40, 35, 0.42)',
    justifyContent: 'flex-end',
  },
  backdropTouchable: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Spacing.xl,
    maxHeight: '78%',
    ...Shadows.card,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  fruitDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentCoral,
  },
  dateText: {
    ...Typography.subtitle,
    fontSize: 15,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    maxHeight: 340,
  },
  scrollContent: {
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  verseBox: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accentGoldDark,
  },
  verseLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  verseLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  verseText: {
    fontFamily: VERSE_FONT,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textPrimary,
  },
  contentBox: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  contentLabel: {
    ...Typography.caption,
    marginBottom: 6,
    fontWeight: '500',
  },
  contentText: {
    ...Typography.body,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
    marginTop: Spacing.sm,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 13,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerSoft,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.danger,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  editText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textOnPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
}));
