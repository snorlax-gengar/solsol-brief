import React from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useColors } from '@/constants/theme';
import { getSeason, Season } from '@/utils/season';

/** 화면 위쪽에만 은은하게 물드는 계절 색. 아래로 갈수록 기본 바탕색이 된다 */
const TINTS: Record<Season, { light: string; dark: string }> = {
  spring: { light: '#FBE2EA', dark: '#2C2030' },
  summer: { light: '#D9EFFA', dark: '#152631' },
  autumn: { light: '#FAE3C6', dark: '#31221A' },
  winter: { light: '#DFE8F6', dark: '#1A2437' },
};

const WASH_HEIGHT = 380;

export function SeasonScreen({
  edges,
  children,
}: {
  edges: Edge[];
  children: React.ReactNode;
}) {
  const Colors = useColors();
  const tint = TINTS[getSeason()][useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.fill, { backgroundColor: Colors.background }]}>
      <View style={styles.wash} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="screenWash" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={tint} stopOpacity={1} />
              <Stop offset="0.35" stopColor={tint} stopOpacity={0.75} />
              <Stop offset="1" stopColor={tint} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#screenWash)" />
        </Svg>
      </View>
      <SafeAreaView style={styles.fill} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  wash: { position: 'absolute', top: 0, left: 0, right: 0, height: WASH_HEIGHT },
});
