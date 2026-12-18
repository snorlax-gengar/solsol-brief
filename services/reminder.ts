import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export interface ReminderSettings {
  enabled: boolean;
  hour: number; // 0~23, 기기 현지 시간
  minute: number; // 0~59
}

/** blocked: 시스템이 더 이상 권한 창을 띄우지 않아 기기 설정에서 켜야 하는 상태 */
export type ReminderPermission = 'granted' | 'denied' | 'blocked';

const STORAGE_KEY = '@solsol_reminder';
const NOTIFICATION_ID = 'solsol-daily-reminder';
const CHANNEL_ID = 'daily-reminder';

export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  hour: 21,
  minute: 0,
};

export const isReminderSupported = Platform.OS !== 'web';

if (isReminderSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function toPermission(
  status: Notifications.NotificationPermissionsStatus,
): ReminderPermission {
  const iosStatus = status.ios?.status;
  const isGranted =
    status.granted ||
    iosStatus === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    iosStatus === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (isGranted) return 'granted';
  return status.canAskAgain ? 'denied' : 'blocked';
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  return toPermission(await Notifications.getPermissionsAsync());
}

export async function requestReminderPermission(): Promise<ReminderPermission> {
  // Android 13 이상은 알림 채널이 있어야 권한 창이 뜬다.
  await ensureChannel();
  return toPermission(await Notifications.requestPermissionsAsync());
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: '일기 리마인더',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function loadReminder(): Promise<ReminderSettings> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return DEFAULT_REMINDER;
  try {
    const saved = JSON.parse(raw) as Partial<ReminderSettings>;
    return { ...DEFAULT_REMINDER, ...saved };
  } catch {
    return DEFAULT_REMINDER;
  }
}

async function applySchedule(settings: ReminderSettings): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID);
  if (!settings.enabled) return;

  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_ID,
    content: {
      title: '솔솔믿음',
      body: '오늘 하루, 말씀 한 소절과 함께 돌아볼까요?',
      data: { screen: 'editor' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: settings.hour,
      minute: settings.minute,
      channelId: CHANNEL_ID,
    },
  });
}

// 시간을 빠르게 여러 번 바꿔도 마지막으로 고른 시간이 남도록 순서대로 처리한다.
let saveQueue: Promise<unknown> = Promise.resolve();

export function saveReminder(settings: ReminderSettings): Promise<void> {
  const result = saveQueue.then(async () => {
    await applySchedule(settings);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  });
  saveQueue = result.catch(() => undefined);
  return result;
}

/** 백업 복원 등으로 설정만 남고 예약이 사라졌으면 다시 예약한다. */
export async function restoreReminderSchedule(): Promise<void> {
  if (!isReminderSupported) return;
  const settings = await loadReminder();
  if (!settings.enabled) return;
  if ((await getReminderPermission()) !== 'granted') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  if (scheduled.some((item) => item.identifier === NOTIFICATION_ID)) return;
  await saveReminder(settings);
}
