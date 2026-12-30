import React from 'react';
import { Circle, Ellipse, G } from 'react-native-svg';
import { Season } from '@/utils/season';

/** 나무 앞에 얹는 계절 장식. 좌표는 TreeCanvas의 320x280 기준 */
const PARTICLES: [number, number, number][] = [
  [38, 66, 3],
  [62, 128, 2.2],
  [96, 34, 2.6],
  [214, 30, 2],
  [278, 110, 3],
  [296, 176, 2.2],
  [30, 188, 2.4],
  [252, 208, 2],
];

const GROUND: [number, number, number][] = [
  [72, 244, 18],
  [104, 250, -24],
  [222, 248, 30],
  [250, 240, -14],
];

export function SeasonDecor({ season }: { season: Season }) {
  if (season === 'summer') return null;

  if (season === 'winter') {
    return (
      <G>
        {PARTICLES.map(([x, y, r]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#B9CCDD" opacity={0.8} />
        ))}
        <Ellipse cx={92} cy={248} rx={30} ry={5} fill="#FFFFFF" opacity={0.75} />
        <Ellipse cx={232} cy={245} rx={36} ry={6} fill="#FFFFFF" opacity={0.75} />
      </G>
    );
  }

  const color = season === 'spring' ? '#F3A9B8' : '#D9853B';
  return (
    <G>
      {PARTICLES.map(([x, y, r]) => (
        <Ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={r * 1.5}
          ry={r}
          fill={color}
          opacity={0.75}
          transform={`rotate(${x % 60} ${x} ${y})`}
        />
      ))}
      {GROUND.map(([x, y, angle]) => (
        <Ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={5}
          ry={2.8}
          fill={color}
          opacity={0.8}
          transform={`rotate(${angle} ${x} ${y})`}
        />
      ))}
    </G>
  );
}
