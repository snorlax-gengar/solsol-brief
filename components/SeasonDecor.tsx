import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { Season } from '@/utils/season';
import { TreeStage } from '@/utils/tree';
import { leafPath, snowCapPath } from '@/components/seasonShapes';

/** 나무 앞에 얹는 계절 장식. 좌표는 TreeCanvas의 320x280 기준 */

/** 단계별 수관의 바깥쪽 원 [cx, cy, r]. TreeStageArtwork의 좌표와 맞춘다 */
const CANOPY: Record<TreeStage, [number, number, number][]> = {
  1: [],
  2: [],
  3: [
    [160, 126, 42],
    [132, 146, 34],
    [188, 146, 34],
  ],
  4: [
    [160, 96, 48],
    [126, 112, 42],
    [194, 112, 42],
    [108, 144, 38],
    [212, 144, 38],
  ],
  5: [
    [160, 82, 54],
    [112, 104, 48],
    [208, 104, 48],
    [94, 142, 44],
    [226, 142, 44],
  ],
};

const GROUND: [number, number, number][] = [
  [62, 246, 18],
  [88, 254, -24],
  [112, 243, 40],
  [132, 252, -8],
  [196, 250, 12],
  [218, 242, 30],
  [240, 254, -35],
  [262, 244, -14],
];

function Bird({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <G transform={`translate(${x}, ${y}) scale(${s})`}>
      <Path d="M-8 1 L-15 -3 L-13 4 Z" fill={color} />
      <Ellipse cx={0} cy={1} rx={9} ry={6.5} fill={color} />
      <Circle cx={7} cy={-3} r={5} fill={color} />
      <Path d="M11 -4 L16 -2.5 L11 -1 Z" fill="#F2A93B" />
      <Circle cx={8.5} cy={-4} r={1} fill="#2F3630" />
      <Path d="M-4 -1 Q-1 -11 6 0 Q1 4 -4 -1 Z" fill="#FFFFFF" opacity={0.75} />
    </G>
  );
}

export function SeasonDecor({ season, stage }: { season: Season; stage: TreeStage }) {
  const canopy = CANOPY[stage];

  if (season === 'summer') return null;

  if (season === 'winter') {
    return (
      <G>
        {/* 가지 위에 쌓인 눈 */}
        {canopy.map(([cx, cy, r]) => (
          <Path key={`${cx}-${cy}`} d={snowCapPath(cx, cy, r)} fill="#FFFFFF" opacity={0.95} />
        ))}
        <Ellipse cx={92} cy={248} rx={34} ry={6} fill="#FFFFFF" opacity={0.85} />
        <Ellipse cx={232} cy={245} rx={40} ry={7} fill="#FFFFFF" opacity={0.85} />
      </G>
    );
  }

  if (season === 'spring') {
    return (
      <G>
        {GROUND.map(([x, y, angle]) => (
          <Ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx={5}
            ry={2.8}
            fill="#F3A9B8"
            transform={`rotate(${angle} ${x} ${y})`}
          />
        ))}
        {/* 새 */}
        <Bird x={46} y={56} s={1} color="#6FA8D6" />
        <Bird x={82} y={38} s={0.75} color="#8FBDE0" />
        <Bird x={268} y={232} s={0.9} color="#B98A63" />
      </G>
    );
  }

  const colors = ['#C8402C', '#E8A32B', '#E06A2C'];
  return (
    <G>
      {/* 쌓인 낙엽 */}
      {GROUND.map(([x, y, angle], i) => (
        <Path
          key={`${x}-${y}`}
          d={leafPath(x, y, 7)}
          fill={colors[i % colors.length]}
          transform={`rotate(${angle * 3} ${x} ${y})`}
        />
      ))}
    </G>
  );
}
