import type { Widget } from 'expo-widgets';
import type { TreeWidgetProps } from './types';

/** 위젯을 지원하지 않는 플랫폼(웹)용 빈 구현 */
export const TreeWidget: Pick<
  Widget<TreeWidgetProps>,
  'updateSnapshot' | 'updateTimeline'
> | null = null;
