import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { useLock } from '@/context/LockContext';
import {
  DEFAULT_REMINDER,
  getReminderPermission,
  loadReminder,
  ReminderPermission,
  ReminderSettings,
  requestReminderPermission,
  saveReminder,
} from '@/services/reminder';

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = HOURS.map((n) => (n - 1) * 5);

function formatTime({ hour, minute }: ReminderSettings): string {
  const period = hour < 12 ? '오전' : '오후';
  return `${period} ${hour % 12 || 12}:${String(minute).padStart(2, '0')}`;
}

function Chip({
  label,
  accessibilityLabel,
  selected,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function ReminderCard() {
  const Colors = useColors();
  const styles = useStyles();
  const { showToast } = useDiary();
  const { runWithSystemPrompt } = useLock();
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDER);
  const [permission, setPermission] = useState<ReminderPermission>('granted');
  const [isReady, setIsReady] = useState(false);

  const refreshPermission = useCallback(() => {
    getReminderPermission()
      .then(setPermission)
      .catch((error) => console.warn('[reminder] Permission check:', error));
  }, []);

  useEffect(() => {
    loadReminder()
      .then(setSettings)
      .catch((error) => console.warn('[reminder] Failed to load:', error))
      .finally(() => setIsReady(true));
    refreshPermission();

    // 기기 설정에서 권한을 바꾸고 돌아온 경우를 반영한다.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPermission();
    });
    return () => subscription.remove();
  }, [refreshPermission]);

  const apply = async (next: ReminderSettings): Promise<boolean> => {
    const previous = settings;
    setSettings(next);
    try {
      await saveReminder(next);
      return true;
    } catch (error) {
      console.warn('[reminder] Failed to save:', error);
      setSettings(previous);
      showToast('알림을 설정하지 못했어요. 다시 시도해 주세요.');
      return false;
    }
  };

  const handleToggle = async (enabled: boolean) => {
    if (enabled) {
      try {
        const result = await runWithSystemPrompt(requestReminderPermission);
        setPermission(result);
        if (result !== 'granted') {
          showToast('알림 권한이 있어야 알려드릴 수 있어요.');
          return;
        }
      } catch (error) {
        console.warn('[reminder] Permission request failed:', error);
        showToast('알림 권한을 확인하지 못했어요.');
        return;
      }
    }
    const next = { ...settings, enabled };
    if ((await apply(next)) && enabled) {
      showToast(`일기를 쓰지 않은 날 ${formatTime(next)}에 알려드릴게요.`);
    }
  };

  const setTime = (hour: number, minute: number) => {
    void apply({ ...settings, hour, minute });
  };
  const isPm = settings.hour >= 12;

  const needsPermission =
    permission === 'blocked' || (settings.enabled && permission !== 'granted');

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>매일 일기 알림</Text>
          <Text style={styles.rowDescription}>
            그날 일기를 아직 쓰지 않았을 때만 알려드려요
          </Text>
        </View>
        <Switch
          value={settings.enabled}
          disabled={!isReady}
          onValueChange={(value) => void handleToggle(value)}
          trackColor={{ true: Colors.primary, false: Colors.border }}
          thumbColor={Colors.surface}
          accessibilityLabel="매일 일기 알림"
        />
      </View>

      {settings.enabled && (
        <View style={styles.timeArea}>
          <Text style={styles.time} accessibilityLiveRegion="polite">
            {formatTime(settings)}
          </Text>
          <View style={styles.chipRow}>
            {['오전', '오후'].map((period, i) => (
              <Chip
                key={period}
                label={period}
                accessibilityLabel={period}
                selected={isPm === (i === 1)}
                onPress={() => setTime((settings.hour % 12) + i * 12, settings.minute)}
              />
            ))}
          </View>
          <View style={styles.chipRow}>
            {HOURS.map((hour) => (
              <Chip
                key={hour}
                label={`${hour}시`}
                accessibilityLabel={`${hour}시`}
                selected={(settings.hour % 12 || 12) === hour}
                onPress={() => setTime((hour % 12) + (isPm ? 12 : 0), settings.minute)}
              />
            ))}
          </View>
          <View style={styles.chipRow}>
            {MINUTES.map((minute) => (
              <Chip
                key={minute}
                label={`${String(minute).padStart(2, '0')}분`}
                accessibilityLabel={`${minute}분`}
                selected={settings.minute === minute}
                onPress={() => setTime(settings.hour, minute)}
              />
            ))}
          </View>
        </View>
      )}

      {needsPermission && (
        <Pressable
          onPress={() => void Linking.openSettings()}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.permissionNotice,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.permissionText}>
            휴대폰에서 알림이 꺼져 있어요. 눌러서 설정을 열어 주세요.
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...Typography.subtitle,
  },
  rowDescription: {
    ...Typography.bodySecondary,
  },
  timeArea: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  time: {
    ...Typography.heroTitle,
    fontSize: 26,
    lineHeight: 36,
    color: Colors.primaryDark,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  chip: {
    minWidth: 52,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
  },
  chipText: {
    ...Typography.body,
    fontSize: 13,
    color: Colors.primaryDark,
  },
  chipTextSelected: {
    color: Colors.textOnPrimary,
  },
  permissionNotice: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  permissionText: {
    ...Typography.bodySecondary,
    color: Colors.danger,
  },
  pressed: {
    opacity: 0.75,
  },
}));
