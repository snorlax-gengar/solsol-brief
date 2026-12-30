import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import {
  DISABLED_LOCK,
  NEW_PIN_LENGTH,
  loadLockSettings,
  LockSettings,
  removePin,
  saveBiometric,
  savePin,
} from '@/services/appLock';
import { onLeaveActive, shouldLockOnReturn } from '@/services/lockPolicy';

type LockStatus = 'loading' | 'locked' | 'unlocked';

/** 시스템 창이 닫힌 뒤 앱이 다시 활성 상태가 되기까지 기다리는 시간 */
const SYSTEM_PROMPT_SETTLE_MS = 600;

interface LockContextValue {
  status: LockStatus;
  settings: LockSettings;
  /** 앱 전환 화면에 일기가 보이지 않도록 가려야 하는 상태 */
  isObscured: boolean;
  unlock: () => void;
  setPin: (pin: string) => Promise<void>;
  disableLock: () => Promise<void>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  /**
   * 권한 창이나 생체인증 창처럼 앱이 직접 띄운 시스템 창 때문에
   * 앱이 잠기지 않게 한다.
   */
  runWithSystemPrompt: <T>(task: () => Promise<T>) => Promise<T>;
}

const LockContext = createContext<LockContextValue | null>(null);

export function LockProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LockStatus>('loading');
  const [settings, setSettings] = useState<LockSettings>(DISABLED_LOCK);
  const [isObscured, setIsObscured] = useState(false);
  const systemPromptCount = useRef(0);
  /** 시스템 창이 떠 있는 동안 앱이 백그라운드로 간 시각 (Android) */
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    let isMounted = true;
    loadLockSettings()
      .then((loaded) => {
        if (!isMounted) return;
        setSettings(loaded);
        setStatus(loaded.enabled ? 'locked' : 'unlocked');
      })
      .catch((error) => {
        // 잠금 여부를 알 수 없으면 일기를 보여주지 않고 잠근다.
        console.warn('[lock] Failed to load lock settings:', error);
        if (!isMounted) return;
        // 자릿수를 알 수 없으면 새 PIN 기준으로 받는다. 맞지 않으면 'PIN을 잊었어요'로 풀 수 있다.
        setSettings({
          enabled: true,
          biometricEnabled: false,
          pinLength: NEW_PIN_LENGTH,
        });
        setStatus('locked');
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!settings.enabled) return;

    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        setIsObscured(false);
        if (shouldLockOnReturn(leftAt.current, Date.now())) setStatus('locked');
        leftAt.current = null;
        return;
      }
      const inPrompt = systemPromptCount.current > 0;
      if (inPrompt && next === 'background') leftAt.current ??= Date.now();
      const decision = onLeaveActive(next, Platform.OS, inPrompt);
      if (decision.obscure) setIsObscured(true);
      if (decision.lock) setStatus('locked');
    });
    return () => subscription.remove();
  }, [settings.enabled]);

  const unlock = useCallback(() => setStatus('unlocked'), []);

  const setPin = useCallback(
    async (pin: string) => setSettings(await savePin(pin, settings)),
    [settings],
  );

  const disableLock = useCallback(async () => {
    setSettings(await removePin());
    setIsObscured(false);
    setStatus('unlocked');
  }, []);

  const setBiometricEnabled = useCallback(
    async (enabled: boolean) =>
      setSettings(await saveBiometric(enabled, settings)),
    [settings],
  );

  const runWithSystemPrompt = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T> => {
      systemPromptCount.current += 1;
      try {
        return await task();
      } finally {
        setTimeout(() => {
          systemPromptCount.current -= 1;
          // 시스템 창이 떠 있는 동안 앱을 실제로 벗어났다면 잠근다.
          if (settings.enabled && AppState.currentState === 'background') {
            setStatus('locked');
          }
        }, SYSTEM_PROMPT_SETTLE_MS);
      }
    },
    [settings.enabled],
  );

  return (
    <LockContext.Provider
      value={{
        status,
        settings,
        isObscured,
        unlock,
        setPin,
        disableLock,
        setBiometricEnabled,
        runWithSystemPrompt,
      }}
    >
      {children}
    </LockContext.Provider>
  );
}

export function useLock() {
  const ctx = useContext(LockContext);
  if (!ctx) {
    throw new Error('useLock must be used inside LockProvider');
  }
  return ctx;
}
