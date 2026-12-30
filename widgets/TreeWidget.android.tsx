import { Box, Image, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  openURL,
  padding,
  paddingAll,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { TreeWidgetProps } from './types';

// Android 위젯은 앱이 열릴 때만 갱신되어 자정에 스스로 바뀌지 못한다.
// 틀린 D+N이나 어제의 ✓가 남지 않도록 날짜와 무관한 값만 표시한다.
function TreeWidgetLayout(props: TreeWidgetProps) {
  'widget';
  return (
    <Box
      modifiers={[
        fillMaxSize(),
        background('#FAF7F2'),
        cornerRadius(20),
        openURL('solsolfaith:///'),
        paddingAll(12),
      ]}
    >
      {props.imageUri ? (
        <Box
          contentAlignment="center"
          modifiers={[fillMaxSize(), padding(0, 18, 0, 18)]}
        >
          <Image
            source={{ uri: props.imageUri }}
            contentDescription={`${props.stageName}, ${props.fruitName ?? '열매'} ${props.totalFruits}`}
            modifiers={[fillMaxSize()]}
          />
        </Box>
      ) : null}
      <Box contentAlignment="topStart" modifiers={[fillMaxWidth()]}>
        <Text style={{ fontSize: 12, fontWeight: 'bold' }} color="#365D42">
          솔솔믿음
        </Text>
      </Box>
      <Box contentAlignment="topEnd" modifiers={[fillMaxWidth()]}>
        <Text style={{ fontSize: 12, fontWeight: 'bold' }} color="#C86147">
          {`Lv.${props.treeStage}`}
        </Text>
      </Box>
      <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
        <Text
          style={{ fontSize: 12, fontWeight: 'bold' }}
          color="#2F3630"
          maxLines={1}
        >
          {props.stageName}
        </Text>
      </Box>
      <Box contentAlignment="bottomEnd" modifiers={[fillMaxSize()]}>
        <Text style={{ fontSize: 12, fontWeight: 'bold' }} color="#C86147">
          {`${props.fruitName ?? '열매'} ${props.totalFruits}`}
        </Text>
      </Box>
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
