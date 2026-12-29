import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export interface LockSettings {
  enabled: boolean;
  biometricEnabled: boolean;
  /** 지금 저장된 PIN의 자릿수. 예전에 정한 4자리 PIN도 그대로 쓸 수 있게 한다. */
  pinLength: number;
}

export type PinResult =
  | { ok: true }
  | { ok: false; attemptsLeft: number; lockedUntil: number };

/** 새로 정하거나 바꾸는 PIN의 자릿수 */
export const NEW_PIN_LENGTH = 6;
export const DISABLED_LOCK: LockSettings = {
  enabled: false,
  biometricEnabled: false,
  pinLength: NEW_PIN_LENGTH,
};
export const isLockSupported = Platform.OS !== 'web';

const SETTINGS_KEY = '@solsol_app_lock';
const ATTEMPTS_KEY = '@solsol_app_lock_attempts';
const PIN_KEY = 'solsol_app_pin';

const ATTEMPTS_PER_ROUND = 5;
const BASE_LOCKOUT_MS = 30_000;
const MAX_LOCKOUT_MS = 5 * 60_000;

const PIN_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function writeSettings(settings: LockSettings): Promise<LockSettings> {
  // 자릿수는 저장된 PIN에서 읽으므로 따로 저장하지 않는다.
  const { enabled, biometricEnabled } = settings;
  await AsyncStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify({ enabled, biometricEnabled }),
  );
  return settings;
}

/**
 * 잠금 설정을 읽는다. PIN은 이 기기의 보안 저장소에만 있으므로
 * 새 기기로 백업을 복원하면 설정만 남는다. 이때는 풀 수 없는 잠금이
 * 되지 않도록 잠금을 끈다. 보안 저장소 읽기 실패는 예외로 알린다.
 */
export async function loadLockSettings(): Promise<LockSettings> {
  if (!isLockSupported) return DISABLED_LOCK;
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) return DISABLED_LOCK;

  const saved = JSON.parse(raw) as Partial<LockSettings>;
  if (!saved.enabled) return DISABLED_LOCK;

  const pin = await SecureStore.getItemAsync(PIN_KEY, PIN_OPTIONS);
  if (pin === null) return writeSettings(DISABLED_LOCK);
  return {
    enabled: true,
    biometricEnabled: saved.biometricEnabled === true,
    pinLength: pin.length,
  };
}

export async function savePin(
  pin: string,
  current: LockSettings,
): Promise<LockSettings> {
  await SecureStore.setItemAsync(PIN_KEY, pin, PIN_OPTIONS);
  await AsyncStorage.removeItem(ATTEMPTS_KEY);
  return writeSettings({ ...current, enabled: true, pinLength: pin.length });
}

export async function removePin(): Promise<LockSettings> {
  // 설정을 먼저 꺼야 중간에 실패해도 풀 수 없는 잠금이 남지 않는다.
  const settings = await writeSettings(DISABLED_LOCK);
  await SecureStore.deleteItemAsync(PIN_KEY, PIN_OPTIONS);
  await AsyncStorage.removeItem(ATTEMPTS_KEY);
  return settings;
}

export function saveBiometric(
  biometricEnabled: boolean,
  current: LockSettings,
): Promise<LockSettings> {
  return writeSettings({ ...current, biometricEnabled });
}

interface AttemptState {
  failures: number;
  lockedUntil: number;
}

async function readAttempts(): Promise<AttemptState> {
  const raw = await AsyncStorage.getItem(ATTEMPTS_KEY);
  return raw
    ? (JSON.parse(raw) as AttemptState)
    : { failures: 0, lockedUntil: 0 };
}

/** 입력이 막혀 있으면 풀리는 시각(ms), 아니면 0 */
export async function getPinLockedUntil(): Promise<number> {
  const { lockedUntil } = await readAttempts();
  return lockedUntil > Date.now() ? lockedUntil : 0;
}

/**
 * PIN을 확인한다. 5번 틀릴 때마다 30초, 1분, 2분… 최대 5분 동안 입력을 막고,
 * 앱을 다시 켜도 횟수가 유지된다.
 */
export async function verifyPin(pin: string): Promise<PinResult> {
  const attempts = await readAttempts();
  if (attempts.lockedUntil > Date.now()) {
    return { ok: false, attemptsLeft: 0, lockedUntil: attempts.lockedUntil };
  }

  const savedPin = await SecureStore.getItemAsync(PIN_KEY, PIN_OPTIONS);
  if (savedPin !== null && savedPin === pin) {
    await AsyncStorage.removeItem(ATTEMPTS_KEY);
    return { ok: true };
  }

  const failures = attempts.failures + 1;
  const isRoundOver = failures % ATTEMPTS_PER_ROUND === 0;
  const round = failures / ATTEMPTS_PER_ROUND;
  const lockedUntil = isRoundOver
    ? Date.now() + Math.min(BASE_LOCKOUT_MS * 2 ** (round - 1), MAX_LOCKOUT_MS)
    : 0;
  await AsyncStorage.setItem(
    ATTEMPTS_KEY,
    JSON.stringify({ failures, lockedUntil }),
  );
  return {
    ok: false,
    attemptsLeft: isRoundOver
      ? 0
      : ATTEMPTS_PER_ROUND - (failures % ATTEMPTS_PER_ROUND),
    lockedUntil,
  };
}

export async function canUseBiometrics(): Promise<boolean> {
  if (!isLockSupported) return false;
  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  return hasHardware && isEnrolled;
}

/** 지문·얼굴 인증만 허용한다. 실패하면 앱 PIN으로 풀게 한다. */
export async function authenticateWithBiometrics(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: '솔솔믿음 잠금 해제',
    cancelLabel: 'PIN 입력',
    fallbackLabel: '',
    disableDeviceFallback: true,
  });
  return result.success;
}

/** PIN을 잊었을 때 기기 잠금(암호·패턴·생체인증)으로 본인을 확인한다. */
export async function authenticateWithDevice(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: '기기 잠금으로 본인 확인',
    cancelLabel: '취소',
  });
  return result.success;
}
