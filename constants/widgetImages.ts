import { ImageRequireSource } from 'react-native';

/**
 * 열매 0~24개일 때의 나무 이미지. 배열 인덱스가 열매 개수다.
 * components/TreeCanvas.tsx의 그림이나 열매 좌표를 바꾸면
 * 파일을 다시 만들고 WIDGET_IMAGE_VERSION을 올린다.
 */
export const WIDGET_TREE_IMAGES: ImageRequireSource[] = [
  require('../assets/widget/tree-00.png'),
  require('../assets/widget/tree-01.png'),
  require('../assets/widget/tree-02.png'),
  require('../assets/widget/tree-03.png'),
  require('../assets/widget/tree-04.png'),
  require('../assets/widget/tree-05.png'),
  require('../assets/widget/tree-06.png'),
  require('../assets/widget/tree-07.png'),
  require('../assets/widget/tree-08.png'),
  require('../assets/widget/tree-09.png'),
  require('../assets/widget/tree-10.png'),
  require('../assets/widget/tree-11.png'),
  require('../assets/widget/tree-12.png'),
  require('../assets/widget/tree-13.png'),
  require('../assets/widget/tree-14.png'),
  require('../assets/widget/tree-15.png'),
  require('../assets/widget/tree-16.png'),
  require('../assets/widget/tree-17.png'),
  require('../assets/widget/tree-18.png'),
  require('../assets/widget/tree-19.png'),
  require('../assets/widget/tree-20.png'),
  require('../assets/widget/tree-21.png'),
  require('../assets/widget/tree-22.png'),
  require('../assets/widget/tree-23.png'),
  require('../assets/widget/tree-24.png'),
];

export const WIDGET_IMAGE_VERSION = 1;
