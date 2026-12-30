import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from '@/components/PrivacyContent';
import { Spacing, useColors, makeStyles } from '@/constants/theme';

export default function PrivacyScreen() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}
        hitSlop={10}
        style={styles.backButton}
        accessibilityRole="button"
      >
        <ChevronLeft size={22} color={Colors.textPrimary} />
        <Text style={styles.backText}>뒤로</Text>
      </Pressable>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>개인정보처리방침</Text>
        <Text style={styles.updated}>시행일 {PRIVACY_UPDATED}</Text>
        {PRIVACY_SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.heading}>{section.title}</Text>
            <Text style={styles.body}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: Spacing.md,
  },
  backText: { fontSize: 15, color: Colors.textPrimary },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  title: { ...Typography.heroTitle },
  updated: { ...Typography.caption },
  section: { gap: Spacing.sm },
  heading: { ...Typography.subtitle },
  body: { ...Typography.body, lineHeight: 24 },
}));
