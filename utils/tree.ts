import { FRUIT_WORDS, Season } from '@/utils/season';

export type TreeStage = 1 | 2 | 3 | 4 | 5;

export interface TreeStageInfo {
  stage: TreeStage;
  name: string;
  description: string;
  minFruits: number;
  nextStageAt: number | null;
}

export interface FruitPosition {
  x: number;
  y: number;
  variant: 'coral' | 'gold';
  scale: number;
}

export const TREE_VIEWBOX_WIDTH = 320;
export const TREE_VIEWBOX_HEIGHT = 280;
export const MAX_VISIBLE_FRUITS = 24;

export const TREE_STAGE_META: Record<TreeStage, TreeStageInfo> = {
  1: {
    stage: 1,
    name: '씨앗',
    description: '첫 신앙일기를 작성해 말씀의 씨앗을 틔워보세요',
    minFruits: 0,
    nextStageAt: 1,
  },
  2: {
    stage: 2,
    name: '새싹',
    description: '여린 새싹이 고요한 아침 햇살을 머금고 있어요',
    minFruits: 1,
    nextStageAt: 4,
  },
  3: {
    stage: 3,
    name: '어린 묘목',
    description: '매일의 묵상이 모여 단단한 줄기로 자라고 있어요',
    minFruits: 4,
    nextStageAt: 10,
  },
  4: {
    stage: 4,
    name: '풍성한 나무',
    description: '푸른 잎 사이로 은혜의 열매가 하나둘 영글어요',
    minFruits: 10,
    nextStageAt: 20,
  },
  5: {
    stage: 5,
    name: '열매 가득한 큰 나무',
    description: '시냇가에 심은 나무처럼 풍성한 열매를 맺었어요',
    minFruits: 20,
    nextStageAt: null,
  },
};

/**
 * 누적 일기(열매) 수에 따른 나무 성장 단계 계산
 * 0개: Stage 1 | 1~3개: Stage 2 | 4~9개: Stage 3 | 10~19개: Stage 4 | 20개 이상: Stage 5
 */
export function getTreeStage(totalFruits: number): TreeStage {
  if (totalFruits <= 0) return 1;
  if (totalFruits <= 3) return 2;
  if (totalFruits <= 9) return 3;
  if (totalFruits <= 19) return 4;
  return 5;
}

/** 마지막 단계 이름은 계절에 달린 것(벚꽃·열매·단풍·눈꽃)을 따른다. */
export function getStageName(stage: TreeStage, season: Season): string {
  return stage === 5
    ? `${FRUIT_WORDS[season].name} 가득한 큰 나무`
    : TREE_STAGE_META[stage].name;
}

export function getTreeStageInfo(totalFruits: number): TreeStageInfo & {
  remainingForNext: number;
} {
  const stage = getTreeStage(totalFruits);
  const info = TREE_STAGE_META[stage];
  const remainingForNext =
    info.nextStageAt !== null ? Math.max(0, info.nextStageAt - totalFruits) : 0;

  return {
    ...info,
    remainingForNext,
  };
}

/**
 * 각 나무 성장 단계별 열매가 맺힐 SVG 좌표 (viewBox: 0 0 320 280 기준)
 */
const STAGE_FRUIT_COORDINATES: Record<TreeStage, FruitPosition[]> = {
  1: [],
  2: [
    { x: 138, y: 186, variant: 'coral', scale: 0.95 },
    { x: 184, y: 180, variant: 'gold', scale: 0.9 },
    { x: 160, y: 162, variant: 'coral', scale: 1.0 },
  ],
  3: [
    { x: 160, y: 108, variant: 'coral', scale: 1.0 },
    { x: 132, y: 126, variant: 'gold', scale: 0.95 },
    { x: 188, y: 124, variant: 'coral', scale: 0.95 },
    { x: 146, y: 148, variant: 'coral', scale: 0.92 },
    { x: 176, y: 148, variant: 'gold', scale: 0.92 },
    { x: 118, y: 150, variant: 'coral', scale: 0.9 },
    { x: 202, y: 148, variant: 'gold', scale: 0.9 },
    { x: 160, y: 130, variant: 'gold', scale: 0.96 },
    { x: 160, y: 162, variant: 'coral', scale: 0.9 },
  ],
  4: [
    { x: 160, y: 74, variant: 'coral', scale: 1.0 },
    { x: 128, y: 88, variant: 'gold', scale: 0.95 },
    { x: 192, y: 88, variant: 'coral', scale: 0.95 },
    { x: 104, y: 116, variant: 'coral', scale: 0.95 },
    { x: 142, y: 110, variant: 'gold', scale: 0.96 },
    { x: 178, y: 110, variant: 'coral', scale: 0.96 },
    { x: 216, y: 116, variant: 'gold', scale: 0.95 },
    { x: 122, y: 136, variant: 'gold', scale: 0.94 },
    { x: 160, y: 132, variant: 'coral', scale: 1.0 },
    { x: 198, y: 136, variant: 'coral', scale: 0.94 },
    { x: 96, y: 148, variant: 'coral', scale: 0.9 },
    { x: 224, y: 148, variant: 'gold', scale: 0.9 },
    { x: 138, y: 156, variant: 'coral', scale: 0.92 },
    { x: 182, y: 156, variant: 'gold', scale: 0.92 },
    { x: 114, y: 166, variant: 'gold', scale: 0.88 },
    { x: 206, y: 166, variant: 'coral', scale: 0.88 },
    { x: 160, y: 162, variant: 'gold', scale: 0.92 },
    { x: 144, y: 82, variant: 'coral', scale: 0.9 },
    { x: 176, y: 82, variant: 'gold', scale: 0.9 },
  ],
  5: [
    { x: 160, y: 54, variant: 'coral', scale: 1.0 },
    { x: 126, y: 68, variant: 'gold', scale: 0.96 },
    { x: 194, y: 68, variant: 'coral', scale: 0.96 },
    { x: 96, y: 90, variant: 'coral', scale: 0.95 },
    { x: 144, y: 84, variant: 'coral', scale: 0.98 },
    { x: 176, y: 84, variant: 'gold', scale: 0.98 },
    { x: 224, y: 90, variant: 'gold', scale: 0.95 },
    { x: 78, y: 118, variant: 'gold', scale: 0.92 },
    { x: 116, y: 108, variant: 'coral', scale: 0.96 },
    { x: 160, y: 104, variant: 'gold', scale: 1.0 },
    { x: 204, y: 108, variant: 'coral', scale: 0.96 },
    { x: 242, y: 118, variant: 'coral', scale: 0.92 },
    { x: 96, y: 138, variant: 'coral', scale: 0.94 },
    { x: 134, y: 130, variant: 'gold', scale: 0.96 },
    { x: 186, y: 130, variant: 'coral', scale: 0.96 },
    { x: 224, y: 138, variant: 'gold', scale: 0.94 },
    { x: 76, y: 152, variant: 'coral', scale: 0.9 },
    { x: 118, y: 156, variant: 'gold', scale: 0.92 },
    { x: 160, y: 146, variant: 'coral', scale: 0.98 },
    { x: 202, y: 156, variant: 'coral', scale: 0.92 },
    { x: 244, y: 152, variant: 'gold', scale: 0.9 },
    { x: 140, y: 168, variant: 'coral', scale: 0.9 },
    { x: 180, y: 168, variant: 'gold', scale: 0.9 },
    { x: 160, y: 124, variant: 'coral', scale: 0.94 },
  ],
};

export function getFruitPositions(stage: TreeStage, count: number): FruitPosition[] {
  const coords = STAGE_FRUIT_COORDINATES[stage];
  const visibleCount = Math.min(count, coords.length, MAX_VISIBLE_FRUITS);
  return coords.slice(0, visibleCount);
}
