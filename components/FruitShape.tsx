import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { Palette } from '@/constants/theme';
import { Season } from '@/utils/season';
import { leafPath } from '@/components/seasonShapes';

/** 일기 하나를 나타내는 그림 (26x26 기준). 여름은 열매, 나머지 계절은 벚꽃·단풍·눈꽃 */

export const FRUIT_WORDS: Record<Season, { name: string; unit: string; object: string }> = {
  spring: { name: '벚꽃', unit: '송이', object: '벚꽃을' },
  summer: { name: '열매', unit: '개', object: '열매를' },
  autumn: { name: '단풍', unit: '장', object: '단풍잎을' },
  winter: { name: '눈꽃', unit: '송이', object: '눈꽃을' },
};

export function FruitShape({
  season,
  variant,
  colors,
}: {
  season: Season;
  variant: 'coral' | 'gold';
  colors: Palette;
}) {
  const alt = variant === 'gold';

  if (season === 'spring') {
    const petal = alt ? '#FF9DB8' : '#EE6F95';
    return (
      <G>
        {[0, 72, 144, 216, 288].map((deg) => (
          // 끝이 살짝 파인 벚꽃잎
          <Path
            key={deg}
            d="M13 13 C7.5 10, 7 3.5, 11 2 L13 4.6 L15 2 C19 3.5, 18.5 10, 13 13 Z"
            fill={petal}
            stroke="#FFFFFF"
            strokeWidth={1.1}
            strokeLinejoin="round"
            transform={`rotate(${deg} 13 13)`}
          />
        ))}
        <Circle cx={13} cy={13} r={2.6} fill="#FFE27A" />
      </G>
    );
  }

  if (season === 'autumn') {
    return (
      <G>
        <Path d="M13 18 Q13.5 22 16 24.5" stroke="#7A4A2E" strokeWidth={1.6} strokeLinecap="round" fill="none" />
        <Path
          d={leafPath(13, 12.5, 11.5)}
          fill={alt ? '#F7C02E' : '#D63A22'}
          stroke="#FFFFFF"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Path d="M13 19 V6 M13 14 L7.5 11 M13 14 L18.5 11" stroke="rgba(255,255,255,0.45)" strokeWidth={0.8} />
      </G>
    );
  }

  if (season === 'winter') {
    const arm = 'M13 13 V2 M13 5.5 L10.2 3.2 M13 5.5 L15.8 3.2';
    return (
      <G>
        <Circle cx={13} cy={13} r={11} fill={alt ? '#BFE3FF' : '#FFFFFF'} opacity={0.28} />
        {/* 어두운 테두리를 먼저 그려 눈 덮인 곳에서도 보이게 한다 */}
        {[
          { color: '#3D6FA8', width: 3.6 },
          { color: alt ? '#CDEBFF' : '#FFFFFF', width: 1.8 },
        ].map((line) => (
          <G key={line.width} stroke={line.color} strokeWidth={line.width} strokeLinecap="round" fill="none">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <Path key={deg} d={arm} transform={`rotate(${deg} 13 13)`} />
            ))}
          </G>
        ))}
        <Circle cx={13} cy={13} r={2.4} fill="#FFFFFF" />
      </G>
    );
  }

  const fill = alt ? colors.accentGold : colors.accentCoral;
  const rim = alt ? colors.accentGoldDark : colors.accentCoralDark;
  return (
    <G>
      {/* 열매 그림자 */}
      <Ellipse cx={13} cy={22.5} rx={6} ry={2} fill="rgba(47,54,48,0.16)" />
      {/* 작은 꼭지와 잎 */}
      <Path d="M13 6.2 C13 4.2, 13.8 3.2, 14.8 2.5" stroke={colors.trunk} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Path d="M13.6 5.2 C16.2 3.2, 19.2 4.2, 18.6 6.4 C17.4 7.4, 15.0 6.8, 13.6 5.2 Z" fill={colors.leafLight} />
      {/* 열매 본체 */}
      <Circle cx={13} cy={14} r={7.8} fill={fill} stroke={rim} strokeWidth={0.9} />
      {/* 하이라이트 */}
      <Ellipse cx={10.4} cy={11.4} rx={2.3} ry={1.5} fill="rgba(255,255,255,0.52)" transform="rotate(-25 10.4 11.4)" />
    </G>
  );
}
