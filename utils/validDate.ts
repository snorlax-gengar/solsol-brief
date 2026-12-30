/** 앱이 만들 수 있는 가장 이른 날짜. 이보다 앞선 날짜는 손상·조작된 값으로 본다 */
export const MIN_DATE = '2000-01-01';

/** 'YYYY-MM-DD' 형식이면서 실제로 있는 날짜인지 */
export function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < MIN_DATE) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
