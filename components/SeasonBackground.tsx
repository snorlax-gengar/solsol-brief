import React from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Season } from '@/utils/season';
import { TreeStage } from '@/utils/tree';

/** 나무 뒤에 깔리는 계절 배경(하늘·해/달·먼 풍경). 좌표는 TreeCanvas의 320x280 기준 */
interface Scene {
  skyTop: string;
  skyBottom: string;
  far: string;
  near: string;
  accent: string;
}

const SCENES: Record<Season, { light: Scene; dark: Scene }> = {
  spring: {
    light: { skyTop: '#BFE2F5', skyBottom: '#FCF1F2', far: '#D5E5C4', near: '#C0DAAE', accent: '#F4B3C2' },
    dark: { skyTop: '#2B2438', skyBottom: '#3A2F3C', far: '#2F3D31', near: '#354636', accent: '#8F5F72' },
  },
  summer: {
    light: { skyTop: '#6FC3F0', skyBottom: '#D8F1FA', far: '#8FC987', near: '#6DB266', accent: '#FFFFFF' },
    dark: { skyTop: '#14263A', skyBottom: '#1F3A48', far: '#1F3A2D', near: '#264736', accent: '#41596B' },
  },
  autumn: {
    light: { skyTop: '#F8D4A6', skyBottom: '#FDF1DC', far: '#E8B368', near: '#D98C4A', accent: '#C8402C' },
    dark: { skyTop: '#33241F', skyBottom: '#4A3327', far: '#4A3824', near: '#57391F', accent: '#8A3A26' },
  },
  winter: {
    // 포근한 느낌: 지평선 쪽에 노을빛
    light: { skyTop: '#A9BBE0', skyBottom: '#FBE3D6', far: '#D3DCEC', near: '#EEF2F8', accent: '#4F746A' },
    dark: { skyTop: '#121A2B', skyBottom: '#3A2F45', far: '#2C3A4C', near: '#46566C', accent: '#24403A' },
  },
};

const STARS: [number, number, number][] = [
  [30, 34, 1.4],
  [70, 70, 1],
  [118, 22, 1.2],
  [186, 40, 1],
  [226, 18, 1.4],
  [300, 92, 1.1],
  [22, 118, 1],
];

function Cloud({ x, y, s, opacity }: { x: number; y: number; s: number; opacity: number }) {
  return (
    <G transform={`translate(${x}, ${y}) scale(${s})`} opacity={opacity}>
      <Ellipse cx={0} cy={6} rx={30} ry={10} fill="#FFFFFF" />
      <Circle cx={-9} cy={1} r={11} fill="#FFFFFF" />
      <Circle cx={8} cy={-2} r={14} fill="#FFFFFF" />
    </G>
  );
}

function SunOrMoon({ season, isDark, scene }: { season: Season; isDark: boolean; scene: Scene }) {
  if (isDark) {
    return (
      <G>
        {STARS.map(([x, y, r]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#F4EFD8" opacity={0.8} />
        ))}
        {/* 초승달 */}
        <Circle cx={266} cy={44} r={15} fill="#F1E6B8" />
        <Circle cx={258} cy={39} r={14} fill={scene.skyTop} />
      </G>
    );
  }
  const sun = {
    spring: { color: '#FFD98E', r: 17 },
    summer: { color: '#FFC93C', r: 22 },
    autumn: { color: '#F59E4C', r: 19 },
    winter: { color: '#FFF3CF', r: 15 },
  }[season];
  return (
    <G>
      {season === 'summer' && (
        <G>
          {/* 강렬한 햇살 */}
          <Circle cx={266} cy={44} r={66} fill="#FFE27A" opacity={0.28} />
          <G stroke="#FFB300" strokeWidth={3.5} strokeLinecap="round">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <Path
                key={deg}
                d={deg % 60 ? 'M266 14 L266 5' : 'M266 13 L266 -2'}
                transform={`rotate(${deg} 266 44)`}
              />
            ))}
          </G>
          <Path d="M266 44 L150 250 L196 256 Z M266 44 L58 232 L84 246 Z" fill="#FFF3B0" opacity={0.2} />
        </G>
      )}
      <Circle cx={266} cy={44} r={sun.r * 1.9} fill={sun.color} opacity={0.25} />
      <Circle cx={266} cy={44} r={sun.r} fill={sun.color} />
    </G>
  );
}

function Scenery({ season, scene, isDark }: { season: Season; scene: Scene; isDark: boolean }) {
  const cloud = isDark ? 0.1 : 0.85;

  if (season === 'spring') {
    const blossoms: [number, number, number][] = [
      [14, 208, 17],
      [36, 214, 13],
      [288, 200, 18],
      [310, 208, 15],
    ];
    return (
      <G>
        <Cloud x={62} y={46} s={0.85} opacity={cloud} />
        <Path d="M0 214 Q60 180 130 206 Q215 172 320 198 L320 250 L0 250 Z" fill={scene.far} />
        {blossoms.map(([x, y, r]) => (
          <G key={x}>
            <Circle cx={x} cy={y} r={r} fill={scene.accent} />
            <Circle cx={x - r / 3} cy={y - r / 3} r={r / 2.2} fill="#FFFFFF" opacity={isDark ? 0.12 : 0.45} />
          </G>
        ))}
        <Path d="M0 228 Q90 204 180 224 Q260 208 320 218 L320 260 L0 260 Z" fill={scene.near} />
      </G>
    );
  }

  if (season === 'summer') {
    return (
      <G>
        <Cloud x={56} y={52} s={1.25} opacity={cloud} />
        <Cloud x={212} y={96} s={0.75} opacity={cloud} />
        <Path d="M0 206 Q52 154 112 196 Q170 140 232 190 Q280 162 320 184 L320 250 L0 250 Z" fill={scene.far} />
        <Path d="M0 226 Q80 190 165 220 Q250 188 320 214 L320 260 L0 260 Z" fill={scene.near} />
      </G>
    );
  }

  if (season === 'autumn') {
    const trees: [number, number, number][] = [
      [24, 200, 14],
      [50, 210, 10],
      [276, 198, 12],
      [301, 190, 16],
    ];
    return (
      <G>
        <Cloud x={74} y={50} s={0.7} opacity={cloud * 0.7} />
        <Path d="M0 204 Q66 160 140 200 Q220 156 320 188 L320 250 L0 250 Z" fill={scene.far} />
        {trees.map(([x, y, r]) => (
          <G key={x}>
            <Rect x={x - 1.5} y={y} width={3} height={r + 8} fill="#8A5A3B" />
            <Ellipse cx={x} cy={y} rx={r * 0.85} ry={r} fill={scene.accent} />
          </G>
        ))}
        <Path d="M0 226 Q90 202 180 222 Q260 204 320 214 L320 260 L0 260 Z" fill={scene.near} />
      </G>
    );
  }

  const pines: [number, number, number][] = [
    [282, 224, 30],
    [304, 220, 46],
  ];
  return (
    <G>
      {/* 눈 덮인 먼 산 */}
      <Path d="M0 210 L66 142 L128 206 L214 134 L320 214 L320 250 L0 250 Z" fill={scene.far} />
      <G fill="#FFFFFF" opacity={isDark ? 0.55 : 1}>
        <Path d="M45 164 L66 142 L88 164 L76 160 L66 169 L56 160 Z" />
        <Path d="M188 157 L214 134 L243 156 L229 153 L216 163 L203 153 Z" />
      </G>
      <Path d="M0 224 Q90 200 180 220 Q260 204 320 214 L320 260 L0 260 Z" fill={scene.near} />
      {/* 불 켜진 오두막 */}
      <Circle cx={38} cy={214} r={30} fill="#FFC766" opacity={isDark ? 0.22 : 0.18} />
      <G fill="#FFFFFF" opacity={0.6}>
        <Circle cx={52} cy={182} r={4} />
        <Circle cx={57} cy={172} r={5.5} />
        <Circle cx={64} cy={160} r={7} />
      </G>
      <Rect x={48} y={188} width={7} height={14} fill="#8E5B45" />
      <Rect x={20} y={206} width={38} height={24} fill="#A97152" />
      <Path d="M13 208 L39 188 L65 208 Z" fill="#7C4E3C" />
      <Path d="M13 208 L39 188 L65 208 L57 208 L39 195 L21 208 Z" fill="#FFFFFF" />
      <Rect x={26} y={213} width={10} height={9} rx={1} fill="#FFD36B" />
      <Rect x={43} y={214} width={9} height={16} rx={1} fill="#6B4233" />
      {pines.map(([x, y, h]) => (
        <Path
          key={x}
          d={`M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y} Z`}
          fill={scene.accent}
        />
      ))}
    </G>
  );
}

/** 여름 나무 그늘. 언덕 위, 나무 아래에 그린다 */
export function SummerShade({ season, stage }: { season: Season; stage: TreeStage }) {
  if (season !== 'summer') return null;
  const rx = [40, 52, 78, 104, 128][stage - 1];
  return <Ellipse cx={146} cy={243} rx={rx} ry={rx * 0.17 + 3} fill="#1F4A2C" opacity={0.3} />;
}

export function SeasonBackground({ season, isDark }: { season: Season; isDark: boolean }) {
  const scene = SCENES[season][isDark ? 'dark' : 'light'];
  return (
    <G>
      <Defs>
        <LinearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={scene.skyTop} />
          <Stop offset="100%" stopColor={scene.skyBottom} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={320} height={280} fill="url(#skyGrad)" />
      <SunOrMoon season={season} isDark={isDark} scene={scene} />
      <Scenery season={season} scene={scene} isDark={isDark} />
    </G>
  );
}
