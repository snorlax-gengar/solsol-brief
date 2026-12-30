import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Delete, Fingerprint } from 'lucide-react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';

interface PinPadProps {
  /** 입력받을 자릿수 */
  length: number;
  title: string;
  message: string;
  error?: string | null;
  disabled?: boolean;
  onComplete: (pin: string) => Promise<void>;
  onBiometricPress?: () => void;
}

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function PinPad({
  length,
  title,
  message,
  error,
  disabled = false,
  onComplete,
  onBiometricPress,
}: PinPadProps) {
  const Colors = useColors();
  const styles = useStyles();
  // 빠르게 연속으로 눌러도 숫자가 빠지지 않도록 최신 값을 ref에도 둔다.
  const pinRef = useRef('');
  const isSubmitting = useRef(false);
  const [filledCount, setFilledCount] = useState(0);

  const updatePin = (next: string) => {
    pinRef.current = next;
    setFilledCount(next.length);
  };

  const handleDigit = async (digit: string) => {
    if (disabled || isSubmitting.current) return;
    const next = pinRef.current + digit;
    updatePin(next);
    if (next.length < length) return;

    isSubmitting.current = true;
    try {
      await onComplete(next);
    } finally {
      updatePin('');
      isSubmitting.current = false;
    }
  };

  const handleDelete = () => {
    if (isSubmitting.current) return;
    updatePin(pinRef.current.slice(0, -1));
  };

  const renderDigit = (digit: string) => (
    <Pressable
      key={digit}
      onPress={() => void handleDigit(digit)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={digit}
      style={({ pressed }) => [
        styles.key,
        styles.digitKey,
        pressed && styles.keyPressed,
        disabled && styles.keyDisabled,
      ]}
    >
      <Text style={styles.digitText}>{digit}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text
        style={[styles.message, error && styles.errorMessage]}
        accessibilityLiveRegion="polite"
      >
        {error ?? message}
      </Text>

      <View
        style={styles.dots}
        accessible
        accessibilityLabel={`PIN ${length}자리 중 ${filledCount}자리 입력됨`}
      >
        {Array.from({ length }, (_, index) => (
          <View
            key={index}
            style={[styles.dot, index < filledCount && styles.dotFilled]}
          />
        ))}
      </View>

      {DIGIT_ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map(renderDigit)}
        </View>
      ))}
      <View style={styles.row}>
        {onBiometricPress ? (
          <Pressable
            onPress={onBiometricPress}
            accessibilityRole="button"
            accessibilityLabel="생체인증으로 잠금 해제"
            style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
          >
            <Fingerprint size={28} color={Colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.key} />
        )}
        {renderDigit('0')}
        <Pressable
          onPress={handleDelete}
          accessibilityRole="button"
          accessibilityLabel="한 자리 지우기"
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          <Delete size={24} color={Colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  container: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  title: {
    ...Typography.heroTitle,
    textAlign: 'center',
  },
  message: {
    ...Typography.bodySecondary,
    minHeight: 42,
    textAlign: 'center',
  },
  errorMessage: {
    color: Colors.danger,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  dotFilled: {
    backgroundColor: Colors.primary,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitKey: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  keyPressed: {
    backgroundColor: Colors.primarySoft,
  },
  keyDisabled: {
    opacity: 0.4,
  },
  digitText: {
    fontSize: 26,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
}));
