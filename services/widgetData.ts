import type { WidgetSnapshot } from '@/services/storage';
import { addDays, getKSTDateString, getKSTMidnight } from '@/utils/date';
import { FRUIT_WORDS, getSeason, Season } from '@/utils/season';
import { TREE_STAGE_META } from '@/utils/tree';
import type { TreeWidgetProps } from '@/widgets/types';

/** 앱을 열지 않아도 iOS 위젯의 D+N이 이어지도록 미리 예약하는 일수 */
const TIMELINE_DAYS = 30;

/** 계절별 나무 그림의 주소 */
export type SeasonImages = Partial<Record<Season, string>>;

/** 그 날짜의 계절에 맞는 이름과 그림을 넣는다 */
function withSeason(props: TreeWidgetProps, date: Date, images: SeasonImages): TreeWidgetProps {
  const season = getSeason(date);
  const imageUri = images[season] ?? props.imageUri;
  return {
    ...props,
    fruitName: FRUIT_WORDS[season].name,
    ...(imageUri ? { imageUri } : null),
  };
}

/** 지금부터 예약 기간 안에 만나는 계절들 */
export function getTimelineSeasons(now: Date = new Date()): Season[] {
  const today = getKSTDateString(now);
  const seasons = new Set([getSeason(now)]);
  for (let day = 1; day <= TIMELINE_DAYS; day += 1) {
    seasons.add(getSeason(getKSTMidnight(addDays(today, day))));
  }
  return [...seasons];
}

export function buildWidgetProps(
  snapshot: WidgetSnapshot,
  images: SeasonImages = {},
  now: Date = new Date(),
): TreeWidgetProps {
  const props: TreeWidgetProps = {
    totalFruits: snapshot.totalFruits,
    treeStage: snapshot.treeStage,
    stageName: TREE_STAGE_META[snapshot.treeStage].name,
    daysSinceStart: snapshot.daysSinceStart,
    hasWrittenToday: snapshot.hasWrittenToday,
  };
  return withSeason(props, now, images);
}

/**
 * 지금 상태와, 이후 매일 한국 시간 자정에 바뀔 상태를 만든다.
 * 자정이 지나면 D+N이 1 늘고 오늘 작성 표시는 꺼진다.
 */
export function buildWidgetTimeline(
  props: TreeWidgetProps,
  now: Date = new Date(),
  images: SeasonImages = {},
): { date: Date; props: TreeWidgetProps }[] {
  const today = getKSTDateString(now);
  const timeline = [{ date: now, props }];
  for (let day = 1; day <= TIMELINE_DAYS; day += 1) {
    const date = getKSTMidnight(addDays(today, day));
    timeline.push({
      date,
      props: withSeason(
        { ...props, daysSinceStart: props.daysSinceStart + day, hasWrittenToday: false },
        date,
        images,
      ),
    });
  }
  return timeline;
}
