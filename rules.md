# RULES: 솔솔믿음 개발 가이드라인

## 1. 기술 스택
- **Framework:** React Native (Expo SDK 최신 버전, TypeScript 필수)
- **Routing:** Expo Router (파일 기반 라우팅, 하단 탭: `홈`, `기록`)
- **Storage:** `@react-native-async-storage/async-storage` (100% 로컬 퍼스트, 백엔드/로그인 없음)
- **Backup:** iOS는 사용자 본인의 iCloud Drive(앱 전용 폴더)에 자동 백업, Android는 Google 자동 백업. 개발자 서버는 두지 않는다. 보조로 파일 내보내기·가져오기
- **Graphics & Icons:** `react-native-svg` (나무·열매 벡터 렌더링), `lucide-react-native` 또는 `@expo/vector-icons`
- **Animation:** `react-native-reanimated` 또는 React Native 기본 `Animated` API (열매 맺힘 바운스 효과)
- **Styling:** React Native `StyleSheet` + `constants/theme.ts` 중앙 컬러/타이포그래피 관리 (별도 CSS 빌드 플러그인 없이 깔끔하게 구현)

## 2. 폴더 구조
```text
app/
  _layout.tsx          # 루트 레이아웃 및 상태 Provider
  (tabs)/
    _layout.tsx        # 하단 탭 네비게이션 (홈 / 성경 / 기록)
    index.tsx          # 홈 화면 (나무, D+N, 랜덤 성구)
    bible.tsx          # 성경 읽기 (개역한글 66권)
    history.tsx        # 기록 모아보기 화면
  editor.tsx           # 일기 작성/수정/삭제 모달 또는 스택 화면
  settings.tsx         # 설정 (리마인더 알림, 앱 잠금)
  pin-setup.tsx        # PIN 등록/변경/해제
components/
  TreeCanvas.tsx       # SVG 나무 성장 단계 + 터치 가능한 열매 렌더링
  VerseCard.tsx        # 랜덤 묵상 성구 카드
  DiaryPreviewModal.tsx# 열매 터치 시 표시되는 일기 상세 팝업
  WidgetPreview.tsx    # 홈 화면 위젯 미리보기 카드
  LoadErrorCard.tsx    # 일기 불러오기 실패 안내
  ReminderCard.tsx     # 설정: 알림 시간
  AppLockCard.tsx      # 설정: 앱 잠금
  LockOverlay.tsx      # 모달 위까지 덮는 잠금/가림막
  LockScreen.tsx       # PIN·생체인증 잠금 화면
  PinPad.tsx           # 숫자 키패드
  bible/               # 성경 장 화면(ChapterPage), 장 번호 띠(ChapterStrip), 책·장 고르기(BiblePicker)
context/
  DiaryContext.tsx     # 일기·스냅샷 상태
  LockContext.tsx      # 잠금 상태
hooks/                 # PIN 확인, 알림 탭 이동
constants/
  theme.ts             # 컬러, 폰트 크기, 여백 토큰
  verses.ts            # 내장 묵상 성구 30개 이상 배열 (개역한글 본문 그대로)
  bibleBooks.ts        # 권별 성경 파일 불러오기 (자동 생성)
assets/bible/          # 개역한글 본문 01~66.json + index.json (손으로 고치지 않음)
  widgetImages.ts      # 위젯용 나무 이미지 목록
services/
  storage.ts           # AsyncStorage CRUD + WidgetSnapshot 자동 동기화 로직
  widget.ts            # 스냅샷 → 네이티브 위젯 전달
  widgetData.ts        # 위젯 표시 값과 iOS 타임라인 계산
  reminder.ts          # 매일 로컬 알림
  appLock.ts           # PIN·생체인증
  backupData.ts        # 백업 형식, 병합(날짜별 최근 수정 우선, 삭제 기록)
  cloudSync.ts         # iCloud 자동 백업과 상태
  backupFile.ts        # 파일 내보내기·가져오기
  bible.ts             # 성경 본문 읽기, 절 표기, 읽던 위치·글자 크기
  bibleHighlights.ts   # 성경 형광펜 (4색)
modules/
  solsol-icloud/       # iCloud Drive 파일 읽기·쓰기 로컬 Expo 모듈 (Swift)
plugins/
  withAndroidBackupRules.js # Android 자동 백업에 일기 DB 포함
widgets/
  TreeWidget.ios.tsx   # iOS 위젯 레이아웃 (SwiftUI)
  TreeWidget.android.tsx # Android 위젯 레이아웃 (Jetpack Compose)
utils/
  date.ts              # 한국 시간(KST) 기준 YYYY-MM-DD, D+N 계산 유틸
  tree.ts              # 열매 개수 → treeStage 계산 및 열매 좌표 매핑
```

## 3. 구현 및 검증 원칙
1. **실행 우선:** `// TODO`나 미구현 목업 없이, `npx expo start`로 즉시 실행하고 일기 작성 → 열매 생성 → 열매 클릭 → 수정/삭제까지 테스트 가능해야 한다.
2. **위젯 데이터 분리 (핵심):** 일기가 추가·수정·삭제될 때마다 `services/storage.ts`에서 `WidgetSnapshot` 객체를 별도 키(`@solsol_widget_snapshot`)로 자동 갱신해, 추후 네이티브 위젯(Phase 2)이 이 키만 읽어갈 수 있게 설계한다.
3. **예외 처리:**
   - 같은 날짜에 일기를 중복 생성하지 않고, 오늘 일기가 이미 있으면 수정 모드로 진입한다.
   - 성구나 본문이 비어있을 때 저장 버튼을 누르면 친절한 안내 메시지를 띄운다.
4. **개발 편의 기능 (프로토타입 전용):**
   - 테스트 시 나무가 1단계부터 5단계까지 자라는 모습을 바로 눈으로 확인할 수 있도록, 기록 화면 상단 또는 하단에 `[샘플 일기 5개 채우기 / 전체 초기화]` 테스트 도구를 작게 포함한다.
   - 이 도구는 `__DEV__`일 때만 표시해 출시 빌드에는 나타나지 않게 한다.

## 3-1. 성경 본문 원칙
- 성경 본문은 **개역한글판만** 쓴다. 개역개정 등 저작권이 있는 번역은 앱·성구·예시 어디에도 넣지 않는다.
- `assets/bible/*.json`은 손으로 고치지 않는다. 바꿔야 하면 [docs/bible-source.md](./docs/bible-source.md)의 방법으로 다시 만든다.
- `constants/verses.ts`의 성구는 참조 범위의 개역한글 본문과 글자 하나까지 같아야 한다.
- 성경을 보여 주는 화면에는 "성경전서 개역한글판 (대한성서공회, 1961)" 출처를 표시한다.

## 3-2. 디자인 원칙
- 색은 고정값을 쓰지 않는다. 컴포넌트에서 `const Colors = useColors();`, 스타일은 `makeStyles((Colors, Typography) => ({...}))`로 만들어 라이트·다크를 모두 지원한다.
- 말씀에만 `VERSE_FONT`(`assets/fonts/SolsolDodum-Medium.ttf`, 고운돋움 획을 조금 굵게 한 것)를 쓴다. 굵기 지정은 하지 않는다(한 가지 굵기만 있음).
- 글자 크기는 12·13·15·17·20·26을 우선 쓴다. 보조 글씨도 바탕과 명암비 4.5:1 이상.

## 4. 문서 및 진행 내역 관리
- 프로젝트 작업 진행 현황, 완료된 기능, 검증 결과 및 향후 과제는 [PROGRESS.md](./PROGRESS.md)에 지속적으로 기록·관리한다.
- 새로운 기능을 구현하거나 구조를 변경할 때는 [PRD.md](./prd.md), [RULES.md](./rules.md)와 함께 [PROGRESS.md](./PROGRESS.md)를 최신 상태로 유지한다.

## EAS 빌드 한도 아끼기 (2026-12-30)
- JavaScript·화면·문구만 바꿨으면 빌드 대신 EAS Update를 쓴다: `npx eas-cli@latest update --channel production --environment production --platform ios --message "설명"`.
- **네이티브가 바뀌면(라이브러리, 위젯, 권한, 아이콘, Expo 버전, app.json의 네이티브 설정) `app.json`의 `version`을 올리고 새로 빌드한다.** 업데이트는 같은 `version`의 빌드에 전달되므로, 올리지 않으면 예전 빌드가 깨질 수 있다.
- 무료 요금제의 iOS 빌드는 월 15회이므로, 수정마다 빌드하지 않고 모아서 한 번에 올린다.
- 빌드 전에 `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform ios`를 통과시킨다.
- 의존성을 바꿨으면 `npm ci --dry-run`으로 `package-lock.json`이 맞는지 확인한다.
- 화면과 JS 동작은 웹 등으로 먼저 확인하고, 네이티브 기능만 TestFlight에서 확인한다.
- 빌드를 권하기 전에 꼭 필요한 빌드인지, 함께 넣을 수정이 남았는지 확인한다.
- **출시 후에는 `production` 업데이트가 모든 사용자에게 바로 간다.** 먼저 시험하려면 `version`마다 한 번 `npx eas-cli@latest build --platform ios --profile beta --auto-submit`로 TestFlight용 빌드(`preview` 채널)를 만들고, `--channel preview`로 올려 확인한 뒤 같은 내용을 `--channel production`으로 올린다. `beta` 빌드는 App Store 심사에 내지 않는다.
