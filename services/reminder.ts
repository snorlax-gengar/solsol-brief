import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getAllDiaries } from '@/services/storage';
import { getKSTDateString } from '@/utils/date';

export interface ReminderSettings {
  enabled: boolean;
  hour: number; // 0~23, 기기 현지 시간
  minute: number; // 0~59
}

/** blocked: 시스템이 더 이상 권한 창을 띄우지 않아 기기 설정에서 켜야 하는 상태 */
export type ReminderPermission = 'granted' | 'denied' | 'blocked';

const STORAGE_KEY = '@solsol_reminder';
const ID_PREFIX = 'solsol-reminder-';
// 예전 버전이 쓰던 매일 반복 알림. 남아 있으면 지운다.
const LEGACY_ID = 'solsol-daily-reminder';
/** 날짜별로 미리 예약해 두는 기간. iOS는 예약 알림을 64개까지만 둔다. */
export const REMINDER_DAYS_AHEAD = 30;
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

/**
 * 앞으로 알림을 보낼 시각(기기 현지 시간)을 정한다.
 * 그날(한국 시간 기준, 앱의 '오늘'과 같은 기준) 일기를 이미 썼으면 건너뛴다.
 */
export function planReminderTimes(
  settings: ReminderSettings,
  writtenDates: Set<string>,
  now: Date = new Date(),
): Date[] {
  const times: Date[] = [];
  for (let day = 0; day < REMINDER_DAYS_AHEAD; day += 1) {
    const time = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + day,
      settings.hour,
      settings.minute,
    );
    if (time <= now) continue;
    if (writtenDates.has(getKSTDateString(time))) continue;
    times.push(time);
  }
  return times;
}

async function readWrittenDates(): Promise<Set<string>> {
  try {
    return new Set((await getAllDiaries()).map((entry) => entry.date));
  } catch (error) {
    // 일기를 읽지 못하면 모든 날에 알린다. 알림이 빠지는 것보다 낫다.
    console.warn('[reminder] Failed to read diaries:', error);
    return new Set();
  }
}

async function cancelReminders(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(
        (item) =>
          item.identifier === LEGACY_ID || item.identifier.startsWith(ID_PREFIX),
      )
      .map((item) =>
        Notifications.cancelScheduledNotificationAsync(item.identifier),
      ),
  );
}

async function applySchedule(
  settings: ReminderSettings,
  writtenDates: Set<string>,
): Promise<void> {
  await cancelReminders();
  if (!settings.enabled) return;

  await ensureChannel();
  await Promise.all(
    planReminderTimes(settings, writtenDates).map((time) =>
      Notifications.scheduleNotificationAsync({
        identifier: `${ID_PREFIX}${getKSTDateString(time)}`,
        content: {
          title: '솔솔믿음',
          body: '오늘 하루, 말씀 한 소절과 함께 돌아볼까요?',
          data: { screen: 'editor' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: time,
          channelId: CHANNEL_ID,
        },
      }),
    ),
  );
}

// 시간을 빠르게 여러 번 바꾸거나 일기를 연달아 저장해도
// 마지막 상태로 예약되도록 순서대로 처리한다.
let saveQueue: Promise<unknown> = Promise.resolve();

function enqueue(task: () => Promise<void>): Promise<void> {
  const result = saveQueue.then(task);
  saveQueue = result.catch(() => undefined);
  return result;
}

export function saveReminder(settings: ReminderSettings): Promise<void> {
  return enqueue(async () => {
    await applySchedule(settings, await readWrittenDates());
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  });
}

/**
 * 일기를 쓰거나 지웠을 때, 앱을 열 때 예약을 다시 맞춘다.
 * 오늘 일기를 쓰면 오늘 알림이 빠지고, 지우면 다시 생긴다.
 * 앱을 열 때마다 30일치를 새로 채운다.
 */
export function refreshReminderSchedule(): Promise<void> {
  if (!isReminderSupported) return Promise.resolve();
  return enqueue(async () => {
    const settings = await loadReminder();
    if (!settings.enabled) {
      await cancelReminders();
      return;
    }
    if ((await getReminderPermission()) !== 'granted') return;
    await applySchedule(settings, await readWrittenDates());
  });
}
