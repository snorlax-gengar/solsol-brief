import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import {
  WIDGET_IMAGE_VERSION,
  WIDGET_TREE_IMAGES,
} from '@/constants/widgetImages';
import type { WidgetSnapshot } from '@/services/storage';
import {
  buildWidgetProps,
  buildWidgetTimeline,
  getTimelineSeasons,
  SeasonImages,
} from '@/services/widgetData';
import type { Season } from '@/utils/season';

// Expo Go와 웹에는 위젯 네이티브 모듈이 없어 불러오기만 해도 예외가 난다.
const isWidgetSupported = Platform.OS !== 'web' && !isRunningInExpoGo();

let updateQueue: Promise<void> = Promise.resolve();

/** 위젯 프로세스가 읽을 수 있는 공유 폴더로 나무 이미지를 복사한다. */
async function prepareTreeImage(
  season: Season,
  totalFruits: number,
): Promise<string | undefined> {
  const [{ Asset }, { File }, { widgetsDirectory }] = await Promise.all([
    import('expo-asset'),
    import('expo-file-system'),
    import('expo-widgets'),
  ]);
  if (!widgetsDirectory) return undefined;

  const images = WIDGET_TREE_IMAGES[season];
  const index = Math.min(totalFruits, images.length - 1);
  const target = new File(
    widgetsDirectory,
    `tree-v${WIDGET_IMAGE_VERSION}-${season}-${index}.png`,
  );
  if (!target.exists) {
    const asset = await Asset.fromModule(
      images[index],
    ).downloadAsync();
    if (!asset.localUri) return undefined;
    await new File(asset.localUri).copy(target);
  }
  return target.uri;
}

async function pushToWidget(snapshot: WidgetSnapshot): Promise<void> {
  const { TreeWidget } = await import('@/widgets/TreeWidget');
  if (!TreeWidget) return;

  const now = new Date();
  // iOS는 계절이 바뀌는 날의 그림까지 미리 넣어 둔다. Android는 지금 그림만 쓴다.
  const seasons = getTimelineSeasons(now).slice(0, Platform.OS === 'ios' ? undefined : 1);
  const images: SeasonImages = {};
  for (const season of seasons) {
    try {
      images[season] = await prepareTreeImage(season, snapshot.totalFruits);
    } catch (error) {
      // 이미지가 없어도 열매 수와 단계는 보여준다.
      console.warn('[widget] Failed to prepare tree image:', error);
    }
  }

  const props = buildWidgetProps(snapshot, images, now);
  if (Platform.OS === 'ios') {
    TreeWidget.updateTimeline(buildWidgetTimeline(props, now, images));
  } else {
    TreeWidget.updateSnapshot(props);
  }
}

/**
 * 홈 화면 위젯을 갱신한다. 실패해도 예외를 던지지 않아
 * 일기 저장 흐름에 영향을 주지 않는다.
 */
export function updateHomeWidget(snapshot: WidgetSnapshot): Promise<void> {
  if (!isWidgetSupported) return Promise.resolve();
  updateQueue = updateQueue
    .then(() => pushToWidget(snapshot))
    .catch((error) => {
      console.warn('[widget] Failed to update home widget:', error);
    });
  return updateQueue;
}
