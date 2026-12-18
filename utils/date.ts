const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const KOREAN_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

function pad2(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

/**
 * 한국 시간(KST, UTC+9) 기준 'YYYY-MM-DD' 문자열 반환
 */
export function getKSTDateString(date: Date = new Date()): string {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  const year = kst.getUTCFullYear();
  const month = kst.getUTCMonth() + 1;
  const day = kst.getUTCDate();
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * 'YYYY-MM-DD' 문자열을 UTC 자정 기준 타임스탬프로 변환
 */
export function dateStringToUtcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

/**
 * 'YYYY-MM-DD' 기준 offsetDays만큼 이동한 날짜 문자열 반환
 */
export function addDays(dateStr: string, offsetDays: number): string {
  const ms = dateStringToUtcMs(dateStr) + offsetDays * DAY_MS;
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/**
 * 'YYYY-MM-DD' 날짜가 한국 시간으로 시작되는(0시) 시각 반환
 */
export function getKSTMidnight(dateStr: string): Date {
  return new Date(dateStringToUtcMs(dateStr) - KST_OFFSET_MS);
}

/**
 * 다음 한국 시간 자정까지 남은 밀리초
 */
export function getMsUntilNextKSTMidnight(now: Date = new Date()): number {
  const tomorrow = addDays(getKSTDateString(now), 1);
  return getKSTMidnight(tomorrow).getTime() - now.getTime();
}

/**
 * 'YYYY년 MM월 DD일 (요일)' 포맷 반환
 */
export function formatKoreanDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const weekdayIndex = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
  const weekday = KOREAN_WEEKDAYS[weekdayIndex];
  return `${y}년 ${pad2(m)}월 ${pad2(d)}일 (${weekday})`;
}

/**
 * 'MM월 DD일 (요일)' 짧은 포맷 반환
 */
export function formatShortKoreanDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const weekdayIndex = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
  const weekday = KOREAN_WEEKDAYS[weekdayIndex];
  return `${m}월 ${d}일 (${weekday})`;
}

/**
 * 성장일기 시작일 기준 경과일(D+N) 계산 (시작 당일 = 1일차)
 */
export function calculateDaysSinceStart(
  startDate: string,
  todayDate: string = getKSTDateString(),
): number {
  const diffDays = Math.floor(
    (dateStringToUtcMs(todayDate) - dateStringToUtcMs(startDate)) / DAY_MS,
  );
  return Math.max(1, diffDays + 1);
}

/**
 * 연속 작성 일수(Streak) 계산
 * - 오늘 작성했으면 오늘부터 거꾸로 연속 일수 계산
 * - 오늘 아직 미작성이면 어제부터 거꾸로 계산해 진행 중인 스트릭 유지
 */
export function calculateStreak(
  dateStrings: string[],
  todayDate: string = getKSTDateString(),
): number {
  if (dateStrings.length === 0) return 0;

  const dateSet = new Set(dateStrings);
  let cursor = dateSet.has(todayDate) ? todayDate : addDays(todayDate, -1);

  if (!dateSet.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
