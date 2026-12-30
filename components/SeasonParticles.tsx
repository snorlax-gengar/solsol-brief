import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { Season } from '@/utils/season';
import { leafPath } from '@/components/seasonShapes';

/** 흩날리는 꽃잎·낙엽·눈. 여름에는 없다 */

// [가로 위치(0~1), 처음 높이(0~1), 크기(px), 한 번 떨어지는 시간(ms)]
const PIECES: [number, number, number, number][] = [
  [0.06, 0.12, 13, 9000],
  [0.16, 0.55, 10, 11000],
  [0.27, 0.3, 8, 12500],
  [0.38, 0.8, 11, 9800],
  [0.47, 0.06, 9, 13000],
  [0.58, 0.65, 12, 10400],
  [0.69, 0.4, 8, 12000],
  [0.77, 0.9, 10, 9400],
  [0.86, 0.22, 13, 11500],
  [0.93, 0.72, 9, 10000],
  [0.12, 0.85, 7, 14000],
  [0.82, 0.5, 7, 13500],
];

function Shape({ season, size, index }: { season: Season; size: number; index: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      {season === 'winter' ? (
        // 눈꽃(일기)과 헷갈리지 않게 내리는 눈은 작은 점으로
        <Circle cx={10} cy={10} r={6} fill="#FFFFFF" />
      ) : season === 'spring' ? (
        <Ellipse cx={10} cy={10} rx={9} ry={6} fill={index % 3 ? '#F6AFC0' : '#FFD9E2'} />
      ) : (
        <Path d={leafPath(10, 10, 10)} fill={['#C8402C', '#F0B53A', '#E06A2C'][index % 3]} />
      )}
    </Svg>
  );
}

function Piece({
  season,
  index,
  width,
  height,
}: {
  season: Season;
  index: number;
  width: number;
  height: number;
}) {
  const [left, start, size, duration] = PIECES[index];
  const [progress] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, duration, reduceMotion]);

  // start 높이에서 시작해 바닥에 닿으면 위에서 다시 내려온다
  const wrap = 1 - start;
  const range = [0, wrap - 0.001, wrap, 1];
  const translateY = progress.interpolate({
    inputRange: range,
    outputRange: [start * height, height, -size, start * height],
  });
  // 꽃잎은 바람을 타고 비스듬히, 낙엽과 눈은 좌우로 흔들리며
  const sway = season === 'spring' ? 46 : season === 'autumn' ? 18 : 9;
  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: season === 'spring' ? [0, sway * 0.5, sway, sway * 0.5, 0] : [0, sway, 0, -sway, 0],
  });
  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: season === 'winter' ? ['0deg', '180deg'] : ['0deg', '720deg'],
  });

  return (
    <Animated.View
      style={[
        styles.piece,
        { left: left * width, transform: [{ translateY }, { translateX }, { rotate }] },
      ]}
    >
      <Shape season={season} size={size} index={index} />
    </Animated.View>
  );
}

export function SeasonParticles({ season }: { season: Season }) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const isFocused = useIsFocused();
  if (season === 'summer') return null;

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setBox({ width, height });
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.layer]}
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {isFocused && box.height > 0 &&
        PIECES.map((_, index) => (
          <Piece key={index} season={season} index={index} width={box.width} height={box.height} />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { overflow: 'hidden' },
  piece: { position: 'absolute', top: 0 },
});
