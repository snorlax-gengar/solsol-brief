/** 계절 장식에 쓰는 SVG 모양 */

/** 단풍잎 모양. (x, y)가 가운데, s는 반지름 */
export function leafPath(x: number, y: number, s: number): string {
  const points: [number, number][] = [
    [0, -1], [0.22, -0.4], [0.72, -0.62], [0.52, -0.1], [1, 0.08], [0.42, 0.34],
    [0.5, 0.72], [0.08, 0.5], [0, 1], [-0.08, 0.5], [-0.5, 0.72], [-0.42, 0.34],
    [-1, 0.08], [-0.52, -0.1], [-0.72, -0.62], [-0.22, -0.4],
  ];
  return `${points.map(([px, py], i) => `${i ? 'L' : 'M'}${x + px * s} ${y + py * s}`).join(' ')} Z`;
}

/** 원의 윗부분에 쌓인 눈. 아래쪽 가장자리는 물결 모양 */
export function snowCapPath(cx: number, cy: number, r: number): string {
  const x = r * 0.77;
  const y = cy - r * 0.64;
  return (
    `M${cx - x} ${y} A${r} ${r} 0 0 1 ${cx + x} ${y} ` +
    `Q${cx + x * 0.66} ${y + 9} ${cx + x * 0.33} ${y - 1} ` +
    `Q${cx} ${y + 10} ${cx - x * 0.33} ${y - 1} ` +
    `Q${cx - x * 0.66} ${y + 9} ${cx - x} ${y} Z`
  );
}
