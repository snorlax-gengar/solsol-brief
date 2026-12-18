import type { WidgetSnapshot } from '@/services/storage';
import { addDays, getKSTDateString, getKSTMidnight } from '@/utils/date';
import { TREE_STAGE_META } from '@/utils/tree';
import type { TreeWidgetProps } from '@/widgets/types';

/** 앱을 열지 않아도 iOS 위젯의 D+N이 이어지도록 미리 예약하는 일수 */
const TIMELINE_DAYS = 30;

export function buildWidgetProps(
  snapshot: WidgetSnapshot,
  imageUri?: string,
): TreeWidgetProps {
  return {
    totalFruits: snapshot.totalFruits,
    treeStage: snapshot.treeStage,
    stageName: TREE_STAGE_META[snapshot.treeStage].name,
    daysSinceStart: snapshot.daysSinceStart,
    hasWrittenToday: snapshot.hasWrittenToday,
    ...(imageUri ? { imageUri } : null),
  };
}

/**
 * 지금 상태와, 이후 매일 한국 시간 자정에 바뀔 상태를 만든다.
 * 자정이 지나면 D+N이 1 늘고 오늘 작성 표시는 꺼진다.
 */
export function buildWidgetTimeline(
  props: TreeWidgetProps,
  now: Date = new Date(),
): { date: Date; props: TreeWidgetProps }[] {
  const today = getKSTDateString(now);
  const timeline = [{ date: now, props }];
  for (let day = 1; day <= TIMELINE_DAYS; day += 1) {
    timeline.push({
      date: getKSTMidnight(addDays(today, day)),
      props: {
        ...props,
        daysSinceStart: props.daysSinceStart + day,
        hasWrittenToday: false,
      },
    });
  }
  return timeline;
}
