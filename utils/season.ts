import { getKSTDateString } from '@/utils/date';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** 한국 시간 기준 달로 계절을 정한다. 나무 그림 표시에만 쓰며 저장하지 않는다 */
export function getSeason(date: Date = new Date()): Season {
  const month = Number(getKSTDateString(date).slice(5, 7));
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
