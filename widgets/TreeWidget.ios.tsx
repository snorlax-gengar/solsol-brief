import { Image, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  containerBackground,
  resizable,
  widgetAccentedRenderingMode,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { TreeWidgetProps } from './types';

// 'widget' 함수는 별도 런타임에서 실행되므로 바깥 상수나 훅을 참조할 수 없다.
function TreeWidgetLayout(props: TreeWidgetProps) {
  'widget';
  // 글씨 없이 그림만 칸에 가득 채운다. 그림이 아직 없으면 잎 모양만 보여준다.
  return (
    <VStack
      modifiers={[
        containerBackground('#FAF7F2', 'widget'),
        widgetURL('solsolfaith:///'),
      ]}
    >
      {props.imageUri ? (
        <Image
          uiImage={props.imageUri}
          modifiers={[
            resizable(),
            widgetAccentedRenderingMode('fullColor'),
            aspectRatio({ contentMode: 'fill' }),
          ]}
        />
      ) : (
        <Image systemName="leaf.fill" size={40} color="#4A7C59" />
      )}
    </VStack>
  );
}

export const TreeWidget = createWidget<TreeWidgetProps>(
  'SolsolTreeWidget',
  TreeWidgetLayout,
  {
    totalFruits: 0,
    stageName: '씨앗',
    treeStage: 1,
    daysSinceStart: 1,
    hasWrittenToday: false,
  },
);
