import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';
import { useLock } from '@/context/LockContext';
import { authenticateWithBiometrics, canUseBiometrics } from '@/services/appLock';

export function AppLockCard() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { showToast } = useDiary();
  const { settings, setBiometricEnabled, runWithSystemPrompt } = useLock();
  const [hasBiometrics, setHasBiometrics] = useState(false);

  useEffect(() => {
    canUseBiometrics()
      .then(setHasBiometrics)
      .catch((error) => console.warn('[lock] Biometric check:', error));
  }, []);

  const handleToggleLock = (enabled: boolean) => {
    router.push({
      pathname: '/pin-setup',
      params: { mode: enabled ? 'create' : 'disable' },
    });
  };

  const handleToggleBiometric = async (enabled: boolean) => {
    try {
      if (enabled && !(await runWithSystemPrompt(authenticateWithBiometrics))) {
        showToast('생체인증을 확인하지 못했어요.');
        return;
      }
      await setBiometricEnabled(enabled);
    } catch (error) {
      console.warn('[lock] Failed to change biometrics:', error);
      showToast('생체인증 설정을 바꾸지 못했어요.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>앱 잠금</Text>
          <Text style={styles.rowDescription}>
            앱을 열거나 돌아올 때 PIN을 확인해요
          </Text>
        </View>
        <Switch
          value={settings.enabled}
          onValueChange={handleToggleLock}
          trackColor={{ true: Colors.primary, false: Colors.border }}
          thumbColor={Colors.surface}
          accessibilityLabel="앱 잠금"
        />
      </View>

      {settings.enabled && (
        <>
          {(hasBiometrics || settings.biometricEnabled) && (
            <View style={[styles.row, styles.divided]}>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>지문·얼굴로 열기</Text>
                <Text style={styles.rowDescription}>
                  인증이 안 되면 PIN으로 열 수 있어요
                </Text>
              </View>
              <Switch
                value={settings.biometricEnabled}
                onValueChange={(value) => void handleToggleBiometric(value)}
                trackColor={{ true: Colors.primary, false: Colors.border }}
                thumbColor={Colors.surface}
                accessibilityLabel="지문·얼굴로 열기"
              />
            </View>
          )}
          <Pressable
            onPress={() =>
              router.push({ pathname: '/pin-setup', params: { mode: 'change' } })
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.row,
              styles.divided,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.rowTitle, styles.rowText]}>PIN 바꾸기</Text>
            <ChevronRight size={18} color={Colors.textMuted} />
          </Pressable>
        </>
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
    paddingHorizontal: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 48,
    paddingVertical: Spacing.lg,
  },
  divided: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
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
  pressed: {
    opacity: 0.75,
  },
}));
