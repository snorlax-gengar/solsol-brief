import { useCallback, useEffect, useState } from 'react';
import { getPinLockedUntil, verifyPin } from '@/services/appLock';

function secondsUntil(timestamp: number): number {
  return Math.max(0, Math.ceil((timestamp - Date.now()) / 1000));
}

/** PIN 확인과 오류 문구, 연속 실패 시 대기 시간을 함께 관리한다. */
export function usePinVerification() {
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const startLockout = useCallback((until: number) => {
    setLockedUntil(until);
    setSecondsLeft(secondsUntil(until));
  }, []);

  useEffect(() => {
    getPinLockedUntil()
      .then((until) => {
        if (until > 0) startLockout(until);
      })
      .catch(() => undefined);
  }, [startLockout]);

  useEffect(() => {
    if (lockedUntil === 0) return;
    const timer = setInterval(() => {
      const remaining = secondsUntil(lockedUntil);
      setSecondsLeft(remaining);
      if (remaining === 0) {
        setLockedUntil(0);
        setError(null);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [lockedUntil]);

  const verify = useCallback(
    async (pin: string): Promise<boolean> => {
      try {
        const result = await verifyPin(pin);
        if (result.ok) {
          setError(null);
          return true;
        }
        if (result.lockedUntil > 0) {
          startLockout(result.lockedUntil);
        } else {
          setError(`PIN이 달라요. ${result.attemptsLeft}번 더 입력할 수 있어요.`);
        }
      } catch (cause) {
        console.warn('[lock] Failed to verify PIN:', cause);
        setError('PIN을 확인하지 못했어요. 다시 시도해 주세요.');
      }
      return false;
    },
    [startLockout],
  );

  const isLockedOut = secondsLeft > 0;
  return {
    verify,
    isLockedOut,
    error: isLockedOut
      ? `여러 번 틀려서 ${secondsLeft}초 뒤에 다시 입력할 수 있어요.`
      : error,
  };
}
