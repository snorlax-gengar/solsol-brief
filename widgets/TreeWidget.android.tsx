import { Box, Image } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  openURL,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { TreeWidgetProps } from './types';

// 글씨 없이 그림만 칸에 채운다.
function TreeWidgetLayout(props: TreeWidgetProps) {
  'widget';
  return (
    <Box
      contentAlignment="center"
      modifiers={[
        fillMaxSize(),
        background('#FAF7F2'),
        cornerRadius(20),
        openURL('solsolfaith:///'),
      ]}
    >
      {props.imageUri ? (
        <Image
          source={{ uri: props.imageUri }}
          contentDescription={`${props.stageName}, ${props.fruitName ?? '열매'} ${props.totalFruits}`}
          modifiers={[fillMaxSize()]}
        />
      ) : null}
    </Box>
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
