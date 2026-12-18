import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';
import { LockOverlay } from '@/components/LockOverlay';
import { DiaryProvider, useDiary } from '@/context/DiaryContext';
import { LockProvider } from '@/context/LockContext';
import { useReminderNavigation } from '@/hooks/useReminderNavigation';
import { Colors, Radius, Shadows, Spacing } from '@/constants/theme';

function ToastOverlay() {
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
  useReminderNavigation();

  return (
    <SafeAreaProvider>
      <LockProvider>
        <DiaryProvider>
          <StatusBar style="dark" />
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
          </Stack>
          <ToastOverlay />
          <LockOverlay />
        </DiaryProvider>
      </LockProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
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
    fontWeight: '600',
  },
});
