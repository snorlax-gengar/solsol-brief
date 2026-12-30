/** 홈 화면 위젯에 전달되는 값. 일기 본문과 성구는 절대 포함하지 않는다. */
export type TreeWidgetProps = {
  totalFruits: number;
  /** 계절마다 다른 이름 (벚꽃·열매·단풍·눈꽃) */
  fruitName?: string;
  stageName: string;
  treeStage: number;
  daysSinceStart: number;
  hasWrittenToday: boolean;
  /** widgetsDirectory에 복사된 나무 이미지의 file:// 주소 */
  imageUri?: string;
};

export const TREE_WIDGET_NAME = 'SolsolTreeWidget';
