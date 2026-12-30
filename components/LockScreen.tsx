import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PinPad } from '@/components/PinPad';
import { Radius, Spacing, makeStyles } from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { useLock } from '@/context/LockContext';
import { usePinVerification } from '@/hooks/usePinVerification';
import {
  authenticateWithBiometrics,
  authenticateWithDevice,
} from '@/services/appLock';

export function LockScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { settings, unlock, disableLock } = useLock();
  const { showToast } = useDiary();
  const { verify, isLockedOut, error } = usePinVerification();
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const isAuthenticating = useRef(false);

  const runBiometrics = useCallback(async () => {
    if (isAuthenticating.current) return;
    isAuthenticating.current = true;
    try {
      if (await authenticateWithBiometrics()) unlock();
    } catch (cause) {
      console.warn('[lock] Biometric authentication failed:', cause);
    } finally {
      isAuthenticating.current = false;
    }
  }, [unlock]);

  // 앱에 들어올 때마다 생체인증을 한 번만 자동으로 띄운다.
  // 취소했을 때 곧바로 다시 뜨지 않도록 백그라운드에 다녀온 경우에만 초기화한다.
  const hasPrompted = useRef(false);
  useEffect(() => {
    if (!settings.biometricEnabled) return;

    const promptOnce = () => {
      if (hasPrompted.current) return;
      hasPrompted.current = true;
      void runBiometrics();
    };

    if (AppState.currentState === 'active') promptOnce();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background' && !isAuthenticating.current) {
        hasPrompted.current = false;
      }
      if (next === 'active') promptOnce();
    });
    return () => subscription.remove();
  }, [settings.biometricEnabled, runBiometrics]);

  const handleRecover = async () => {
    if (isAuthenticating.current) return;
    isAuthenticating.current = true;
    try {
      if (await authenticateWithDevice()) {
        await disableLock();
        showToast('PIN을 해제했어요. 설정에서 새로 등록해 주세요.');
      } else {
        setRecoveryError('본인 확인을 마치지 못했어요. 다시 시도해 주세요.');
      }
    } catch (cause) {
      console.warn('[lock] PIN recovery failed:', cause);
      setRecoveryError('본인 확인을 마치지 못했어요. 다시 시도해 주세요.');
    } finally {
      isAuthenticating.current = false;
    }
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.lg },
      ]}
    >
      <View style={styles.body}>
        {isRecovering ? (
          <View style={styles.recovery}>
            <Text style={styles.recoveryTitle}>PIN을 잊으셨나요?</Text>
            <Text style={styles.recoveryText}>
              휴대폰 잠금으로 본인을 확인하면 앱 PIN을 해제해요. 일기는 그대로
              남아 있어요.
            </Text>
            {recoveryError && (
              <Text style={styles.recoveryError}>{recoveryError}</Text>
            )}
            <Pressable
              onPress={() => void handleRecover()}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.recoveryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.recoveryButtonText}>
                휴대폰 잠금으로 확인
              </Text>
            </Pressable>
          </View>
        ) : (
          <PinPad
            title="솔솔믿음"
            length={settings.pinLength}
            message={`PIN ${settings.pinLength}자리를 입력해 주세요`}
            error={error}
            disabled={isLockedOut}
            onComplete={async (pin) => {
              if (await verify(pin)) unlock();
            }}
            onBiometricPress={
              settings.biometricEnabled ? () => void runBiometrics() : undefined
            }
          />
        )}
      </View>

      <Pressable
        onPress={() => {
          setRecoveryError(null);
          setIsRecovering((prev) => !prev);
        }}
        accessibilityRole="button"
        style={styles.switchButton}
      >
        <Text style={styles.switchText}>
          {isRecovering ? 'PIN 입력으로 돌아가기' : 'PIN을 잊었어요'}
        </Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  recovery: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  recoveryTitle: {
    ...Typography.heroTitle,
    textAlign: 'center',
  },
  recoveryText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  recoveryError: {
    ...Typography.bodySecondary,
    color: Colors.danger,
    textAlign: 'center',
  },
  recoveryButton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  recoveryButtonText: {
    color: Colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.85,
  },
  switchButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchText: {
    ...Typography.bodySecondary,
    fontWeight: '500',
  },
}));
