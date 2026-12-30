import { useCallback, useState } from 'react';
import { useDiary } from '@/context/DiaryContext';

/** 표시가 깜빡이고 사라지지 않도록 최소로 보여주는 시간 */
const MIN_SPINNER_MS = 600;
/** iCloud 응답이 늦어도 이 시간이 지나면 표시를 거둔다. 동기화는 뒤에서 계속된다 */
const MAX_SPINNER_MS = 4000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** 목록 맨 위에서 당기면 일기와 iCloud 백업 상태를 다시 읽는다 */
export function usePullRefresh() {
  const { refresh } = useDiary();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        Promise.race([refresh(), wait(MAX_SPINNER_MS)]),
        wait(MIN_SPINNER_MS),
      ]);
    } catch (error) {
      console.warn('[refresh] Failed:', error);
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return { refreshing, onRefresh };
}
