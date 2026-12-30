import AsyncStorage from '@react-native-async-storage/async-storage';

/** 저장하지 않고 쓰던 글. 이 기기에만 두고 백업에는 넣지 않는다 */
export interface Draft {
  verse: string;
  content: string;
  /** 이 글을 쓰기 시작한 저장본의 수정 시각. 새 일기면 없다 */
  baseUpdatedAt?: string;
}

export const DRAFT_KEY = '@solsol_editor_draft';

type Drafts = Record<string, Draft>;

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

async function readAll(): Promise<Drafts> {
  const raw = await AsyncStorage.getItem(DRAFT_KEY);
  const parsed: unknown = raw ? JSON.parse(raw) : {};
  return parsed && typeof parsed === 'object' ? (parsed as Drafts) : {};
}

export function loadDraft(date: string): Promise<Draft | null> {
  return enqueue(async () => {
    const draft = (await readAll())[date];
    return draft && typeof draft.verse === 'string' && typeof draft.content === 'string'
      ? draft
      : null;
  }).catch((error) => {
    console.warn('[draft] Failed to load:', error);
    return null;
  });
}

/** draft가 null이면 그 날짜의 임시 글을 지운다. 실패하면 false */
export function saveDraft(date: string, draft: Draft | null): Promise<boolean> {
  return enqueue(async () => {
    const all = await readAll();
    if (draft) all[date] = draft;
    else if (date in all) delete all[date];
    else return true;
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(all));
    return true;
  }).catch((error) => {
    console.warn('[draft] Failed to save:', error);
    return false;
  });
}

/** 전체 초기화 때 쓴다 */
export function clearDrafts(): Promise<void> {
  return enqueue(() => AsyncStorage.removeItem(DRAFT_KEY));
}
