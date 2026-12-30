import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  lineLimit,
  resizable,
  widgetAccentedRenderingMode,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { TreeWidgetProps } from './types';

// 'widget' 함수는 별도 런타임에서 실행되므로 바깥 상수나 훅을 참조할 수 없다.
function TreeWidgetLayout(props: TreeWidgetProps) {
  'widget';
  const small = font({ size: 12, weight: 'bold' });

  return (
    <VStack
      spacing={4}
      modifiers={[
        containerBackground('#FAF7F2', 'widget'),
        widgetURL('solsolfaith:///'),
      ]}
    >
      <HStack>
        <Text modifiers={[small, foregroundStyle('#365D42')]}>솔솔믿음</Text>
        <Spacer />
        <Text modifiers={[small, foregroundStyle('#C86147')]}>
          {`D+${props.daysSinceStart}`}
        </Text>
      </HStack>
      {props.imageUri ? (
        <Image
          uiImage={props.imageUri}
          modifiers={[
            resizable(),
            widgetAccentedRenderingMode('fullColor'),
            aspectRatio({ contentMode: 'fit' }),
          ]}
        />
      ) : (
        <Spacer />
      )}
      <HStack>
        <Text
          modifiers={[small, foregroundStyle('#2F3630'), lineLimit(1)]}
        >
          {props.stageName}
        </Text>
        <Spacer />
        <Text
          modifiers={[
            small,
            foregroundStyle(props.hasWrittenToday ? '#365D42' : '#C86147'),
          ]}
        >
          {`${props.fruitName ?? '열매'} ${props.totalFruits}${props.hasWrittenToday ? ' ✓' : ''}`}
        </Text>
      </HStack>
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
