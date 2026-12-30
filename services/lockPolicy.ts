/** 앱 상태가 바뀔 때 잠글지·가릴지 정하는 규칙 (화면과 분리해 시험할 수 있게 둔다) */

/** Android에서 파일 고르기·공유 창에 머무를 수 있는 시간. 넘으면 돌아올 때 잠근다 */
export const PROMPT_GRACE_MS = 60_000;

export interface LeaveDecision {
  obscure: boolean;
  lock: boolean;
}

export function onLeaveActive(
  next: string,
  platform: string,
  inSystemPrompt: boolean,
): LeaveDecision {
  const isIOS = platform === 'ios';
  if (!inSystemPrompt) {
    return { obscure: isIOS, lock: next === 'background' };
  }
  // iOS의 공유 창·파일 고르기·Face ID·권한 창은 'inactive'까지만 간다.
  // 'background'는 앱을 실제로 벗어난 것이므로 창이 떠 있어도 잠근다.
  if (isIOS) {
    const left = next === 'background';
    return { obscure: left, lock: left };
  }
  // Android의 파일 고르기·공유 창은 별도 화면이라 'background'가 된다. 시간으로 판단한다.
  return { obscure: false, lock: false };
}

export function shouldLockOnReturn(leftAt: number | null, now: number): boolean {
  return leftAt !== null && now - leftAt > PROMPT_GRACE_MS;
}
