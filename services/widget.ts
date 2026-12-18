import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import {
  WIDGET_IMAGE_VERSION,
  WIDGET_TREE_IMAGES,
} from '@/constants/widgetImages';
import type { WidgetSnapshot } from '@/services/storage';
import { buildWidgetProps, buildWidgetTimeline } from '@/services/widgetData';

// Expo Go와 웹에는 위젯 네이티브 모듈이 없어 불러오기만 해도 예외가 난다.
const isWidgetSupported = Platform.OS !== 'web' && !isRunningInExpoGo();

let updateQueue: Promise<void> = Promise.resolve();

/** 위젯 프로세스가 읽을 수 있는 공유 폴더로 나무 이미지를 복사한다. */
async function prepareTreeImage(
  totalFruits: number,
): Promise<string | undefined> {
  const [{ Asset }, { File }, { widgetsDirectory }] = await Promise.all([
    import('expo-asset'),
    import('expo-file-system'),
    import('expo-widgets'),
  ]);
  if (!widgetsDirectory) return undefined;

  const index = Math.min(totalFruits, WIDGET_TREE_IMAGES.length - 1);
  const target = new File(
    widgetsDirectory,
    `tree-v${WIDGET_IMAGE_VERSION}-${index}.png`,
  );
  if (!target.exists) {
    const asset = await Asset.fromModule(
      WIDGET_TREE_IMAGES[index],
    ).downloadAsync();
    if (!asset.localUri) return undefined;
    await new File(asset.localUri).copy(target);
  }
  return target.uri;
}

async function pushToWidget(snapshot: WidgetSnapshot): Promise<void> {
  const { TreeWidget } = await import('@/widgets/TreeWidget');
  if (!TreeWidget) return;

  let imageUri: string | undefined;
  try {
    imageUri = await prepareTreeImage(snapshot.totalFruits);
  } catch (error) {
    // 이미지가 없어도 열매 수와 단계는 보여준다.
    console.warn('[widget] Failed to prepare tree image:', error);
  }

  const props = buildWidgetProps(snapshot, imageUri);
  if (Platform.OS === 'ios') {
    TreeWidget.updateTimeline(buildWidgetTimeline(props));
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
