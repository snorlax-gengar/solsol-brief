import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { ChevronRight } from 'lucide-react-native';
import { SUPPORT_EMAIL } from '@/constants/support';
import { Radius, Spacing, useColors, makeStyles } from '@/constants/theme';
import { useDiary } from '@/context/DiaryContext';

export function AboutCard() {
  const Colors = useColors();
  const styles = useStyles();
  const router = useRouter();
  const { showToast } = useDiary();

  const contact = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() =>
      showToast(`메일 앱을 열지 못했어요. ${SUPPORT_EMAIL}로 보내 주세요.`),
    );
  };

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => router.push('/privacy')}
        accessibilityRole="button"
        style={styles.row}
      >
        <Text style={styles.label}>개인정보처리방침</Text>
        <ChevronRight size={18} color={Colors.textMuted} />
      </Pressable>
      {SUPPORT_EMAIL ? (
        <Pressable onPress={contact} accessibilityRole="button" style={styles.row}>
          <Text style={styles.label}>문의하기</Text>
          <ChevronRight size={18} color={Colors.textMuted} />
        </Pressable>
      ) : null}
      <View style={styles.row}>
        <Text style={styles.label}>앱 버전</Text>
        <Text style={styles.value}>{Constants.expoConfig?.version ?? '-'}</Text>
      </View>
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
    justifyContent: 'space-between',
    minHeight: 48,
  },
  label: { ...Typography.body },
  value: { ...Typography.bodySecondary },
}));
