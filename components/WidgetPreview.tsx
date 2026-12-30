import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronUp, Smartphone } from 'lucide-react-native';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { DiaryEntry, WidgetSnapshot } from '@/services/storage';
import { getStageName, getTreeStageInfo } from '@/utils/tree';
import { TreeCanvas } from '@/components/TreeCanvas';
import { FRUIT_WORDS, getSeason } from '@/utils/season';

interface WidgetPreviewProps {
  entries: DiaryEntry[];
  snapshot: WidgetSnapshot;
}

export function WidgetPreview({ entries, snapshot }: WidgetPreviewProps) {
  const Colors = useColors();
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  const stageInfo = getTreeStageInfo(snapshot.totalFruits);

  // Android 위젯은 자정에 스스로 바뀌지 못해 날짜 정보를 표시하지 않는다.
  const showsToday = Platform.OS !== 'android';
  const isDone = showsToday && snapshot.hasWrittenToday;
  const widgetLabel = showsToday
    ? `D+${snapshot.daysSinceStart}`
    : `Lv.${stageInfo.stage}`;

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
            <View style={styles.widgetTopRow}>
              <Text style={styles.widgetAppName}>솔솔믿음</Text>
              <Text style={styles.widgetDay}>{widgetLabel}</Text>
            </View>

            <View style={styles.widgetTreeArea}>
              <TreeCanvas entries={entries} compact />
            </View>

            <View style={styles.widgetBottomRow}>
              <Text style={styles.widgetStage} numberOfLines={1}>
                {getStageName(stageInfo.stage, getSeason())}
              </Text>
              <View
                style={[
                  styles.widgetFruitPill,
                  isDone && styles.widgetFruitPillDone,
                ]}
              >
                <Text
                  style={[
                    styles.widgetFruitText,
                    isDone && styles.widgetFruitTextDone,
                  ]}
                >
                  {FRUIT_WORDS[getSeason()].name} {snapshot.totalFruits}
                  {isDone ? ' ✓' : ''}
                </Text>
              </View>
            </View>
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
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  widgetTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  widgetAppName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  widgetDay: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accentCoralDark,
  },
  widgetTreeArea: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  widgetBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  widgetStage: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  widgetFruitPill: {
    backgroundColor: Colors.accentCoralSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  widgetFruitPillDone: {
    backgroundColor: Colors.primarySoft,
  },
  widgetFruitText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.accentCoralDark,
  },
  widgetFruitTextDone: {
    color: Colors.primaryDark,
  },
  helperText: {
    ...Typography.caption,
    textAlign: 'center',
    lineHeight: 18,
  },
}));
