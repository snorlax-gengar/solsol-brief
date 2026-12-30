import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { removeExportedFiles } from '@/services/backupFile';
import { LockOverlay } from '@/components/LockOverlay';
import { DiaryProvider, useDiary } from '@/context/DiaryContext';
import { LockProvider } from '@/context/LockContext';
import { useReminderNavigation } from '@/hooks/useReminderNavigation';
import {
  Radius,
  Shadows,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';

function ToastOverlay() {
  const Colors = useColors();
  const styles = useStyles();
  const { toastMessage } = useDiary();
  const insets = useSafeAreaInsets();

  if (!toastMessage) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.toastContainer, { top: insets.top + 12 }]}
    >
      <View style={styles.toastPill}>
        <Sparkles size={15} color={Colors.accentGold} />
        <Text style={styles.toastText}>{toastMessage}</Text>
      </View>
    </View>
  );
}

export default function RootLayout() {
  // 말씀용 글꼴을 먼저 불러온다. 실패해도 기본 글꼴로 계속 실행한다.
  const [fontsLoaded, fontError] = useFonts({
    'SolsolDodum-Medium': require('../assets/fonts/SolsolDodum-Medium.ttf'),
  });
  if (!fontsLoaded && !fontError) return null;
  return <AppRoot />;
}

function AppRoot() {
  const Colors = useColors();
  // 화면 전환·키보드 뒤로 비치는 바탕색도 화면 모드를 따른다.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(Colors.background);
  }, [Colors.background]);
  useReminderNavigation();
  // 지난번에 남은 내보내기 파일(암호화 안 된 일기)을 지운다.
  useEffect(() => removeExportedFiles(), []);

  return (
    <SafeAreaProvider>
      <LockProvider>
        <DiaryProvider>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="editor"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
                headerShown: false,
              }}
            />
            <Stack.Screen name="settings" />
            <Stack.Screen name="pin-setup" />
            <Stack.Screen name="privacy" />
          </Stack>
          <ToastOverlay />
          <LockOverlay />
        </DiaryProvider>
      </LockProvider>
    </SafeAreaProvider>
  );
}

const useStyles = makeStyles((Colors) => ({
  toastContainer: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    alignItems: 'center',
    zIndex: 999,
  },
  toastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.textPrimary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 11,
    borderRadius: Radius.full,
    ...Shadows.floating,
  },
  toastText: {
    color: Colors.textOnPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
}));
