import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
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

const MINUTE_STEP = 5;
const MINUTES_PER_DAY = 24 * 60;

function formatTime({ hour, minute }: ReminderSettings): string {
  const period = hour < 12 ? '오전' : '오후';
  return `${period} ${hour % 12 || 12}:${String(minute).padStart(2, '0')}`;
}

function StepButton({
  label,
  icon: Icon,
  onPress,
}: {
  label: string;
  icon: typeof Minus;
  onPress: () => void;
}) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
    >
      <Icon size={18} color={Colors.primaryDark} />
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

  const shiftTime = (deltaMinutes: number) => {
    const total =
      (settings.hour * 60 + settings.minute + deltaMinutes + MINUTES_PER_DAY) %
      MINUTES_PER_DAY;
    void apply({
      ...settings,
      hour: Math.floor(total / 60),
      minute: total % 60,
    });
  };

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
          <View style={styles.stepRow}>
            <View style={styles.stepper}>
              <StepButton
                label="한 시간 앞당기기"
                icon={Minus}
                onPress={() => shiftTime(-60)}
              />
              <Text style={styles.stepLabel}>시</Text>
              <StepButton
                label="한 시간 늦추기"
                icon={Plus}
                onPress={() => shiftTime(60)}
              />
            </View>
            <View style={styles.stepper}>
              <StepButton
                label="5분 앞당기기"
                icon={Minus}
                onPress={() => shiftTime(-MINUTE_STEP)}
              />
              <Text style={styles.stepLabel}>분</Text>
              <StepButton
                label="5분 늦추기"
                icon={Plus}
                onPress={() => shiftTime(MINUTE_STEP)}
              />
            </View>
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
  stepRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  stepLabel: {
    ...Typography.body,
    minWidth: 18,
    textAlign: 'center',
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
