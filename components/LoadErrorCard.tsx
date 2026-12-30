import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';

interface LoadErrorCardProps {
  onRetry: () => void;
}

export function LoadErrorCard({ onRetry }: LoadErrorCardProps) {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>기록을 불러오지 못했어요</Text>
      <Text style={styles.message}>
        저장된 일기를 지키기 위해 지금은 새로 쓸 수 없어요. 다시 불러온 뒤
        이어서 작성해 주세요.
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <RotateCcw size={15} color={Colors.textOnPrimary} />
        <Text style={styles.buttonText}>다시 불러오기</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  container: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  title: {
    ...Typography.subtitle,
    textAlign: 'center',
  },
  message: {
    ...Typography.bodySecondary,
    textAlign: 'center',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
    minHeight: 44,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.full,
    backgroundColor: Colors.primary,
  },
  buttonText: {
    color: Colors.textOnPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.85,
  },
}));
