import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { PinPad } from '@/components/PinPad';
import { Spacing, useColors, makeStyles } from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { useLock } from '@/context/LockContext';
import { usePinVerification } from '@/hooks/usePinVerification';
import { NEW_PIN_LENGTH } from '@/services/appLock';

type Step = 'verify' | 'create' | 'confirm';

export default function PinSetupScreen() {
  const { status } = useLock();
  // 잠금 설정을 읽기 전에 열리면 기존 PIN 확인을 건너뛸 수 있다.
  if (status === 'loading') return null;
  return <PinSetupForm />;
}

function PinSetupForm() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { settings, setPin, disableLock } = useLock();
  const { showToast } = useDiary();
  const { verify, isLockedOut, error: verifyError } = usePinVerification();

  const isDisabling = mode === 'disable';
  const [step, setStep] = useState<Step>(() =>
    settings.enabled ? 'verify' : 'create',
  );
  const [firstPin, setFirstPin] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);

  const close = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings');
    }
  };

  const handleVerify = async (pin: string) => {
    if (!(await verify(pin))) return;
    if (!isDisabling) {
      setStep('create');
      return;
    }
    try {
      await disableLock();
      showToast('앱 잠금을 껐어요.');
      close();
    } catch (cause) {
      console.warn('[lock] Failed to disable lock:', cause);
      setSetupError('잠금을 끄지 못했어요. 다시 시도해 주세요.');
    }
  };

  const handleCreate = async (pin: string) => {
    setFirstPin(pin);
    setSetupError(null);
    setStep('confirm');
  };

  const handleConfirm = async (pin: string) => {
    if (pin !== firstPin) {
      setSetupError('두 PIN이 서로 달라요. 처음부터 다시 정해 주세요.');
      setStep('create');
      return;
    }
    try {
      await setPin(pin);
      showToast('앱 잠금을 설정했어요.');
      close();
    } catch (cause) {
      console.warn('[lock] Failed to save PIN:', cause);
      setSetupError('PIN을 저장하지 못했어요. 다시 시도해 주세요.');
      setStep('create');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Pressable
        onPress={close}
        hitSlop={10}
        style={styles.closeButton}
        accessibilityRole="button"
      >
        <ChevronLeft size={22} color={Colors.textPrimary} />
        <Text style={styles.closeText}>닫기</Text>
      </Pressable>

      <View style={styles.body}>
        {step === 'verify' && (
          <PinPad
            title="현재 PIN"
            length={settings.pinLength}
            message={
              isDisabling
                ? '잠금을 끄려면 현재 PIN을 입력해 주세요'
                : '지금 쓰는 PIN을 먼저 입력해 주세요'
            }
            error={verifyError ?? setupError}
            disabled={isLockedOut}
            onComplete={handleVerify}
          />
        )}
        {step === 'create' && (
          <PinPad
            title="새 PIN"
            length={NEW_PIN_LENGTH}
            message={`앱을 열 때 사용할 숫자 ${NEW_PIN_LENGTH}자리를 정해 주세요`}
            error={setupError}
            onComplete={handleCreate}
          />
        )}
        {step === 'confirm' && (
          <PinPad
            title="PIN 확인"
            length={NEW_PIN_LENGTH}
            message="같은 PIN을 한 번 더 입력해 주세요"
            onComplete={handleConfirm}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors) => ({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  closeText: {
    fontSize: 15,
    color: Colors.textPrimary,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
}));
