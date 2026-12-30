import React from 'react';
import { Platform, Pressable, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { AppLockCard } from '@/components/AppLockCard';
import { BackupCard } from '@/components/BackupCard';
import { ReminderCard } from '@/components/ReminderCard';
import { WidgetPreview } from '@/components/WidgetPreview';
import { useDiary } from '@/context/DiaryContext';
import { Spacing, useColors, makeStyles } from '@/constants/theme';
import { isLockSupported } from '@/services/appLock';
import { isReminderSupported } from '@/services/reminder';

export default function SettingsScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { entries, snapshot } = useDiary();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Pressable
        onPress={handleBack}
        hitSlop={10}
        style={styles.backButton}
        accessibilityRole="button"
      >
        <ChevronLeft size={22} color={Colors.textPrimary} />
        <Text style={styles.backText}>뒤로</Text>
      </Pressable>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>설정</Text>
        {isReminderSupported && <ReminderCard />}
        {isLockSupported && <AppLockCard />}
        {Platform.OS !== 'web' && <BackupCard />}
        <WidgetPreview entries={entries} snapshot={snapshot} />
        {!isReminderSupported && !isLockSupported && (
          <Text style={styles.unsupported}>
            알림과 앱 잠금은 휴대폰 앱에서 설정할 수 있어요.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  backText: {
    fontSize: 15,
    color: Colors.textPrimary,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  title: {
    ...Typography.heroTitle,
  },
  unsupported: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
}));
