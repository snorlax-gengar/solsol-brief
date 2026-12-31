import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Smartphone } from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { DiaryEntry } from '@/services/storage';
import { TreeCanvas } from '@/components/TreeCanvas';

interface WidgetPreviewProps {
  entries: DiaryEntry[];
}

export function WidgetPreview({ entries }: WidgetPreviewProps) {
  const Colors = useColors();
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={styles.toggleHeader}
      >
        <View style={styles.toggleLeft}>
          <View style={styles.iconCircle}>
            <Smartphone size={15} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.title}>홈 화면 위젯 미리보기</Text>
            <Text style={styles.subtitle}>
              일기를 쓰면 위젯의 나무도 함께 자라요
            </Text>
          </View>
        </View>
        {expanded ? (
          <ChevronUp size={18} color={Colors.textSecondary} />
        ) : (
          <ChevronDown size={18} color={Colors.textSecondary} />
        )}
      </Pressable>

      {expanded && (
        <View style={styles.previewArea}>
          <View style={styles.widgetSquare}>
            <TreeCanvas entries={entries} compact />
          </View>

          <Text style={styles.helperText}>
            휴대폰 홈 화면을 길게 눌러 솔솔믿음 위젯을 추가해 보세요. 일기
            내용은 위젯에 표시되지 않아요.
          </Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    overflow: 'hidden',
    ...Shadows.soft,
  },
  toggleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  previewArea: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.xs,
    gap: Spacing.md,
  },
  widgetSquare: {
    width: 176,
    height: 176,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  helperText: {
    ...Typography.caption,
    textAlign: 'center',
    lineHeight: 18,
  },
}));
