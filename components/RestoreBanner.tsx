import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import {
  Radius,
  Spacing,
  useColors,
  makeStyles,
} from '@/constants/theme';

/**
 * 일기가 하나도 없고 iCloud에 예전 백업이 있는지 확인하는 동안 홈에 보여 준다.
 * 재설치한 사용자가 빈 나무를 보고 일기가 사라졌다고 걱정하지 않게 하기 위해서다.
 */
export function RestoreBanner() {
  const Colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.banner} accessibilityLiveRegion="polite">
      <ActivityIndicator size="small" color={Colors.primary} />
      <View style={styles.text}>
        <Text style={styles.title}>
          iCloud에 예전 일기가 있는지 확인하고 있어요
        </Text>
        <Text style={styles.detail}>
          앱을 다시 설치했다면 1분 안에 일기가 돌아와요.
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...Typography.body,
    fontWeight: '500',
    color: Colors.primaryDark,
  },
  detail: {
    ...Typography.caption,
    color: Colors.primaryDark,
  },
}));
