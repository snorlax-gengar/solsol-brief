import React from 'react';
import { BackHandler, Modal, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { LockScreen } from '@/components/LockScreen';
import { makeStyles } from '@/constants/theme';
import { useLock } from '@/context/LockContext';

/**
 * 잠금 화면과 앱 전환 화면 가림막.
 * 작성 화면과 일기 상세 팝업은 네이티브 모달이라 일반 View로는 덮이지 않는다.
 * iOS는 창 전체 오버레이, Android는 가장 위에 뜨는 Modal을 사용한다.
 */
export function LockOverlay() {
  const styles = useStyles();
  const { status, isObscured } = useLock();

  if (status === 'loading') {
    return <View style={styles.cover} />;
  }

  const isLocked = status === 'locked';
  if (!isLocked && !isObscured) return null;

  if (Platform.OS === 'ios') {
    return (
      <FullWindowOverlay unstable_accessibilityContainerViewIsModal>
        <View style={styles.cover}>{isLocked && <LockScreen />}</View>
      </FullWindowOverlay>
    );
  }

  return (
    <Modal
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => BackHandler.exitApp()}
    >
      <View style={styles.cover}>{isLocked && <LockScreen />}</View>
    </Modal>
  );
}

const useStyles = makeStyles((Colors) => ({
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.background,
  },
}));
