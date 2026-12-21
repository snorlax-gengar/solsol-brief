import { useEffect, useState } from 'react';
import { Keyboard, KeyboardEvent, LayoutAnimation, Platform } from 'react-native';

/**
 * iOS 키보드 높이. 작성 화면은 iOS에서 시트 모달로 떠서
 * KeyboardAvoidingView가 높이를 잘못 계산하므로 직접 계산한다.
 * Android는 시스템이 화면 크기를 줄여 주므로 항상 0이다.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;

    const animate = (event: KeyboardEvent) => {
      if (event.duration > 0) {
        LayoutAnimation.configureNext(
          LayoutAnimation.create(
            event.duration,
            LayoutAnimation.Types.keyboard,
            LayoutAnimation.Properties.opacity,
          ),
        );
      }
    };

    const show = Keyboard.addListener('keyboardWillShow', (event) => {
      animate(event);
      setHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (event) => {
      animate(event);
      setHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
}
