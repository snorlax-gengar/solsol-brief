# PROGRESS: 나의 신앙일기 - 솔솔믿음 진행 내역

이 문서는 **솔솔믿음 (나의 신앙일기)** 프로젝트의 작업 진행 현황, 구현된 파일 목록, 검증 결과 및 향후 계획을 관리합니다.

- 참고 문서: [PRD.md](./prd.md) | [RULES.md](./rules.md) | [README.md](./README.md)

---

## 현재 상태 요약
- **현재 단계:** Phase 2 진행 중 (안정성 수정, 리마인더, 앱 잠금, 홈 화면 위젯 구현 완료 / 실기기 확인 전)
- **최종 업데이트:** 2026-12-30
- **기술 스택:** Expo SDK 58 (`~58.1.4`), React Native `0.88.2`, TypeScript, Expo Router, AsyncStorage, `react-native-svg`, `lucide-react-native`, `expo-notifications`, `expo-local-authentication`, `expo-secure-store`, `expo-widgets`, `expo-clipboard`

---

## Phase 1: MVP 프로토타입 완료 내역

### 1. 프로젝트 초기화 및 환경 구성
- [x] Expo TypeScript 프로젝트 초기화 (`app/` 루트 라우팅 구조 적용)
- [x] 앱 메타데이터 및 테마 배경색(`#FAF7F2`) 설정 (`app.json`, `package.json`, `tsconfig.json`)
- [x] 필수 패키지 설치 (`@react-native-async-storage/async-storage`, `react-native-svg`, `lucide-react-native`)
- [x] ESLint(`eslint-config-expo`) 구성 완료

### 2. 상수 · 유틸 · 로컬 저장소 레이어
- [x] `constants/theme.ts` — Soft Warm Minimal 컬러 팔레트, 타이포그래피, 여백, 반경, 크로스 플랫폼 그림자 토큰
- [x] `constants/verses.ts` — 내장 묵상 성구 36개 및 직전 성구 제외 랜덤 추출 유틸(`getRandomVerse`, `formatVerse`)
- [x] `utils/date.ts` — KST(UTC+9) 기준 `YYYY-MM-DD`, 한국어 날짜 포맷, 시작일 기준 `D+N`, 연속 작성 일수(Streak) 계산
- [x] `utils/tree.ts` — 누적 열매 수 기반 5단계 성장 로직(`0` / `1~3` / `4~9` / `10~19` / `20+`) 및 단계별 열매 SVG 좌표 매핑
- [x] `services/storage.ts` — AsyncStorage 기반 일기 CRUD, 동일 날짜 중복 생성 방지, `@solsol_widget_snapshot` 자동 동기화, 프로토타입 테스트용 샘플 5개 생성(`seedSampleDiaries`) 및 전체 초기화(`clearAllDiaries`)

### 3. UI 컴포넌트
- [x] `components/TreeCanvas.tsx` — SVG 5단계 나무 일러스트, 클릭 가능한 열매(코랄/골드), 신규 열매 바운스 & 빛 번짐 애니메이션, 최대 24개 초과 시 총 열매 배지 표시, 위젯용 `compact` 모드 지원
- [x] `components/VerseCard.tsx` — 랜덤 묵상 성구 표시, 새로고침, `[이 말씀으로 일기 쓰기]` 연결
- [x] `components/DiaryPreviewModal.tsx` — 열매 터치 시 해당 날짜의 성구/본문 상세 보기 바텀시트 및 수정/삭제 액션
- [x] `components/WidgetPreview.tsx` — Phase 2 대비 2×2 바탕화면 위젯 미리보기 접기/펼치기 카드

### 4. 화면 및 상태 관리
- [x] `context/DiaryContext.tsx` — 전역 일기·위젯 스냅샷 상태, 토스트 알림(`새 열매가 맺혔어요!`), 신규 열매 하이라이트 상태 관리
- [x] `app/_layout.tsx` — 루트 레이아웃, `DiaryProvider`, 모달 스택(`editor`), 상단 토스트 오버레이
- [x] `app/(tabs)/_layout.tsx` — `홈` / `성경` / `기록` 하단 탭 네비게이션 (`성경` 탭은 2026-12-30 추가)
- [x] `app/(tabs)/index.tsx` — 상단 `D+N` 및 오늘 작성 상태 배지, 나무 캔버스, 랜덤 성구 카드, 위젯 미리보기, 하단 고정 메인 액션 버튼
- [x] `app/editor.tsx` — 날짜 헤더, `[오늘의 랜덤 성구 담기]`, 빈 값 유효성 안내, 신규 작성/수정/삭제(`Alert.alert` 확인 포함)
- [x] `app/(tabs)/history.tsx` — 총 누적 열매·연속 작성 일수·현재 나무 단계 요약, 최신순 일기 리스트, 하단 `[샘플 일기 5개 채우기 / 전체 초기화]` 테스트 도구

---

## Phase 2: 완료 내역 (2026-12-18)

### 1. 안정성 수정
- [x] 일기 읽기 실패나 데이터 손상을 "일기 없음"으로 처리하지 않음. 이전에는 이 상태에서 저장하면 기존 일기가 모두 덮어써질 수 있었음. 이제 저장을 막고 `[다시 불러오기]`를 안내
- [x] 저장소 작업을 순서대로 실행해 동시 저장 시 유실 방지
- [x] 앱 복귀와 한국 시간 자정에 D+N, 오늘 작성 배지, 스냅샷 갱신
- [x] 작성 화면이 바로 열릴 때(알림, 링크) 기존 오늘 일기가 빈 화면으로 열리던 문제 수정
- [x] 스냅샷 쓰기에 실패해도 일기 저장은 성공으로 처리

### 2. 일기 리마인더
- [x] 매일 1회 로컬 알림, 5분 단위 시간 설정(기본 오후 9시, 기기 현지 시간), 알림을 누르면 작성 화면으로 이동
- [x] 권한이 꺼져 있으면 기기 설정으로 안내
- [x] 그날 일기를 이미 썼으면 알림을 보내지 않음 (2026-12-22). 매일 반복 예약 대신 앞으로 30일치를 날짜별로 예약하고, 일기를 쓴 날(한국 시간 기준)은 뺀다. 앱을 열 때, 일기 저장·삭제, iCloud·파일에서 가져올 때 다시 맞춘다. 예전 반복 알림은 자동으로 지운다
- 제한: 앱을 30일 넘게 열지 않으면 그 뒤로는 알림이 오지 않는다 (iOS 예약 알림 64개 제한)
- 검증: 예약 계획·쓴 날 제외·삭제 시 복구·설정 변경 테스트 8건을 한국·미국 서부·UTC+14 시간대에서 통과

### 3. 앱 잠금
- [x] 4자리 PIN(기기 보안 저장소에 보관)과 지문·얼굴 인증, 앱을 벗어나면 즉시 잠금
- [x] PIN 6자리로 변경 (2026-12-29). 새로 정하거나 바꾸는 PIN만 6자리이고, 이미 설정한 4자리 PIN은 저장된 PIN의 길이를 읽어 그대로 4자리로 입력받는다(업데이트 후 잠긴 채 못 여는 일 방지). 테스트 7건 통과
- [x] 5회 실패마다 30초부터 최대 5분까지 입력 제한(앱을 다시 켜도 유지)
- [x] PIN을 잊으면 휴대폰 잠금으로 본인 확인 후 해제. 휴대폰 잠금이 없는 기기에서는 복구할 수 없음
- [x] iOS 앱 전환 화면 가림막. Android 최근 앱 화면은 별도 차단이 없음
- 제한: 화면 잠금이며 일기 데이터 자체를 암호화하지는 않음

### 4. 홈 화면 나무 위젯 (`expo-widgets`)
- [x] iOS(소형)와 Android(2×2). `syncWidgetSnapshot`이 `@solsol_widget_snapshot` 저장 직후 위젯도 갱신
- [x] 일기 본문과 성구는 위젯에 전달하지 않음
- [x] iOS는 30일치 타임라인을 예약해 앱을 열지 않아도 자정에 D+N이 바뀜
- [x] Android는 앱을 열지 않으면 갱신되지 않으므로 D+N과 ✓ 대신 단계(Lv.)와 열매 수만 표시
- `assets/widget/*.png`는 `TreeCanvas` compact 모드를 열매 0~24개로 렌더링한 이미지다. 나무 그림이나 열매 좌표를 바꾸면 다시 만들고 `WIDGET_IMAGE_VERSION`을 올릴 것

### 실행 시 주의
- 위젯과 iOS Face ID는 Expo Go에서 동작하지 않음. `npx expo run:android|ios` 또는 EAS 개발 빌드 필요
- iOS 개발 빌드: `eas.json`(development 프로필)과 `expo-dev-client` 추가(2026-12-21). `npx eas-cli@latest build --profile development --platform ios`로 빌드 후 `npx expo start`로 연결
- 앱 식별자 확정 (2026-12-28): iOS `com.gengarileo.Solsol`, Android `com.gengarileo.solsol`, 위젯 `com.gengarileo.Solsol.ExpoWidgetsTarget`, App Group `group.com.gengarileo.Solsol`, iCloud `iCloud.com.gengarileo.Solsol` (이전 앱 매듭의 `com.gengarileo.Maedeup`과 같은 규칙). 딥링크 스킴 `solsolfaith`은 그대로

---

## 일기 백업 (2026-12-21)
- **iOS iCloud 자동 백업:** `modules/solsol-icloud`(Swift 로컬 모듈)가 앱 전용 iCloud 컨테이너의 `Documents/solsol-diary-backup.json`을 읽고 쓴다. 파일 앱에는 보이지 않는다. `app.json`에 iCloud 권한(컨테이너 `iCloud.com.gengarileo.Solsol`, CloudDocuments) 추가
- **동기화 시점:** 앱 실행, 앱 복귀, 일기 저장·삭제 1.5초 뒤, 설정의 [지금 백업하기]
- **병합 규칙 (`services/backupData.ts`):** 날짜마다 나중에 수정한 일기를 남기고, 지운 날짜는 `@solsol_deleted_dates`에 기록해 다른 기기·백업에서 되살아나지 않게 한다
- **덮어쓰기 방지:** iCloud에 백업이 있는지 확실히 확인하지 못했거나(시간 초과) 백업 파일이 손상됐으면 쓰지 않는다. 재설치 직후 빈 기록으로 백업을 지우는 일을 막기 위해서다. 일기도 백업도 없으면 빈 백업을 만들지 않는다
- **상태 안내:** 설정 > 일기 백업에 상태와 마지막 백업 시각 표시. iCloud 로그인 안 됨, 앱의 iCloud Drive 꺼짐, 저장 공간 부족은 처음 한 번 토스트로 알린다(일기가 있을 때만)
- **Android:** `expo-secure-store` 기본 백업 규칙은 설정 파일만 포함해 일기 DB가 빠졌다. `plugins/withAndroidBackupRules.js`로 일기 DB와 설정을 포함하고 PIN만 제외하도록 바꿈
- **파일 내보내기·가져오기:** 설정에서 JSON 파일로 공유 시트를 열거나, 파일을 골라 같은 규칙으로 합친다 (`expo-sharing`, `expo-document-picker` 추가)
- **보안 점검 반영 (2026-12-29):** 파일 가져오기가 파일 안의 삭제 기록과 수정 시각을 그대로 따라서, 조작된 파일로 일기가 지워지거나(iCloud로도 퍼짐) 같은 날짜 일기가 바뀔 수 있었다. 가져오기는 `addMissingEntries`로 바꿔 **이 기기에 없는 날짜만 추가**하고, 삭제 기록과 파일의 시작일은 무시하며, 미래 시각은 지금으로 맞춘다. 내보내기 전에는 "일기 내용이 암호화 없이 들어 있다"는 확인 창을 띄운다. 테스트 7건 통과
- 남은 보안 과제: Android 최근 앱 화면에서 잠금 시 화면 가리기(Android 출시 때)
- **검증:** tsc·lint 통과, iOS·웹 번들 통과, `prebuild`로 iCloud 권한과 Android 백업 규칙 생성 확인, 로컬 모듈 자동 연결 확인. 병합·동기화 시나리오 테스트 17건 통과(재설치 복원, iCloud 확인 실패·손상 파일 시 덮어쓰지 않음, 두 기기 삭제·추가 반영, 상태 표시 등, iCloud는 모의 객체)
- **첫 EAS 빌드 수정 (2026-12-28):** 업로드 오류 값이 `NSError`(숫자 코드)로 넘어와 `CocoaError`처럼 비교한 부분이 컴파일 오류 → 오류 영역과 숫자 코드로 비교하도록 수정. EAS가 추가한 `ITSAppUsesNonExemptEncryption: false`는 유지
- **재설치 복원 보강 (2026-12-29):** TestFlight에서 재설치 후 자동으로 복원되지 않고 [동기화]를 눌러야 돌아오는 문제 발견. 재설치 직후 iCloud 파일 목록이 늦게 와서 '백업 없음'으로 판단했기 때문이며, 이때 새 일기를 쓰면 기존 백업을 덮어쓸 위험도 있었다.
  - 네이티브: 목록 검색에서 결과가 없으면 6초 더 기다리며 갱신을 확인. 읽을 때 iCloud가 보관한 충돌 버전도 함께 돌려주고, 합쳐서 쓴 뒤 `resolveConflicts`로 정리
  - 앱: 이 설치에서 백업 유무를 확인하기 전(`@solsol_cloud_confirmed`)에는 '없음'을 믿지 않고 15초마다 다시 확인, 1분 넘게 없을 때만 새 백업 생성. 그동안 상태는 `checking`이고 절대 쓰지 않음. 연결 실패는 10·30·90초 뒤 재시도. 복원되면 "iCloud에서 일기 N개를 가져왔어요" 토스트
  - 설정: 버튼 이름 [지금 백업하기] → [지금 동기화하기], 양방향이라는 설명 추가
  - 홈 안내 띠 (`components/RestoreBanner.tsx`): 일기가 하나도 없고 iCloud 백업을 확인하는 중이면 "iCloud에 예전 일기가 있는지 확인하고 있어요" 표시. 새로 설치해 저장된 상태가 없을 때의 기본 상태를 `checking`으로 바꿔 첫 확인(수십 초)부터 보이게 함. 찾으면 복원 토스트, 1분 동안 없으면 조용히 사라짐
  - 검증: tsc·lint 통과, 새 시나리오 7건(확인 중 덮어쓰지 않음, 늦게 온 목록으로 복원+새 일기 합치기, 첫 사용자 1분 뒤 백업, 충돌 버전 복구, 깨진 버전 건너뜀 등)과 기존 45건 통과. Swift 변경분은 다음 EAS 빌드에서 컴파일 확인
- **미확인:** Swift 모듈 컴파일과 실제 iCloud 동작은 개발 빌드에서 확인 필요. 앱 식별자를 바꾸면 iCloud 컨테이너 이름도 함께 바꿀 것

## 성경 읽기 (2026-12-30)
- [x] 성경 66권 전체(개역한글) 내장 — `assets/bible/01.json`~`66.json`(권별, 약 4.5MB) + `index.json`(책 이름, 장별 절 수). 1,189장 31,101절
  - 권 파일은 그 책을 처음 열 때만 불러온다 (`constants/bibleBooks.ts`의 `BOOK_LOADERS`, 자동 생성 파일)
  - 표기: "성경전서 개역한글판 (대한성서공회, 1961) · 저작권 보호기간 만료" — 각 장 끝과 책 고르기 화면에 표시
  - **개역개정 본문은 저작권이 살아 있으므로 섞지 않는다.** 본문 글자는 고치지 않는다 (아래 교정 원칙 제외)
- [x] 데이터 출처와 검증 — [docs/bible-source.md](./docs/bible-source.md)
- [x] `services/bible.ts` — 책 목록, 장 위치 계산, 본문 읽기, 절 범위 표기(`요한복음 3:16-18, 20`), 읽던 위치(`@solsol_bible_position`)·글자 크기(`@solsol_bible_font_size`) 저장. 저장값이 잘못되면 창세기 1장, 17pt로 시작
- [x] `app/(tabs)/bible.tsx` — 성경 탭
  - 좌우로 넘기면 이전/다음 장 (책 경계도 이어짐), 상단 ‹ › 버튼
  - 제목을 누르면 책 → 장 고르기 (`components/bible/BiblePicker.tsx`, 구약/신약 나눔, 1장짜리 책은 바로 이동)
  - 글자 크기 6단계(15~27pt), 다시 열면 읽던 장에서 시작
  - 절을 누르면 선택(여러 절 가능) → `이 말씀으로 일기 쓰기`(홈 성구 카드와 같은 방식으로 오늘 일기 편집 화면에 성구로 넣음) / 복사(본문 + 출처) / 선택 해제
- [x] `constants/verses.ts` 내장 성구 36개를 개역한글 본문으로 교체 — 기존 문구는 4개만 일치했고 나머지는 개역개정 표현이 섞이거나 일부만 들어 있었음. 이제 참조 범위의 개역한글 본문 전체와 정확히 같다 (테스트로 확인)
- [x] 검증: `npx tsc --noEmit` 통과, `npx expo lint` 통과, `npx expo export --platform ios` 번들 성공(Hermes 9.7MB), 성경 데이터·위치 저장 모의 테스트 12개 통과
- [x] 피드백 반영 (2026-12-30): 장 넘기는 방법이 안 보임 → 각 장 끝에 `다음 · 창세기 2장` 버튼과 `이전` 버튼, "좌우로 밀어서 넘길 수도 있어요" 안내 추가, 상단 ‹ › 버튼을 초록 원형으로 눈에 띄게. 장/책 고르기 칸은 화면 너비에 맞춰 칸 수를 자동 계산(아이폰 기준 장 5칸, 책 3칸), 숫자 가운데 정렬, 현재 장은 초록으로 채움
- [x] 피드백 반영 2차 (2026-12-30)
  - 권 이동을 장 이동과 따로: 1줄은 `‹ 창세기 ▾ ›`(화살표 = 이전/다음 권, 이름 = 권 목록), 2줄은 이 권의 장 번호 띠(`components/bible/ChapterStrip.tsx`, 현재 장이 가운데로 따라감). 권의 마지막 장 끝 버튼은 `다음 권 · 출애굽기`
  - 형광펜: 절 선택 → 노랑·초록·분홍·파랑 4색, 칠한 절이 있으면 `지우기`. `services/bibleHighlights.ts`, 키 `@solsol_bible_highlights`(`책:장:절` → 색). 선택 표시는 점선 테두리로 바꿔 형광펜 색과 구분
  - 글자 크기: 최소(15pt)·최대(27pt)에 닿으면 해당 버튼을 숨김 (자리는 유지)
  - 검증: tsc·lint 통과, 형광펜 모의 테스트 8개 통과, 웹 빌드 화면 확인
  - 참고: 형광펜은 아직 이 기기에만 저장된다 (iCloud·파일 백업에 안 들어감). 일기 DB로 옮길 때 함께 백업 대상에 넣는다
- [ ] 실기기 확인: 스와이프 넘김 부드러움, 시편 119편처럼 긴 장, 글자 크기, 일기 쓰기 연결, 복사

### 다음 단계 계획: 검색 + 일기 DB
- 성경 검색을 넣을 때 SQLite(`expo-sqlite`)를 쓴다
  - `bible.db`: 앱에 넣어 배포하는 **읽기 전용** 성경 DB (FTS로 검색). 업데이트 때 통째로 교체
  - `diary.db`: 사용자 일기용 **별도** DB. 성경 DB와 섞지 않아야 성경 데이터 교체가 일기에 영향을 주지 않는다
- 일기를 AsyncStorage → `diary.db`로 옮기는 방법 (한 번만 실행)
  1. 기존 AsyncStorage 일기를 그대로 두고 DB로 복사
  2. 개수와 내용을 비교해 같을 때만 "옮김 완료" 표시. 다르면 다음 실행 때 다시 시도
  3. 몇 번의 버전 동안 AsyncStorage 원본을 지우지 않는다 (되돌릴 수 있게)
  4. 위젯 스냅샷(`@solsol_widget_snapshot`), 리마인더, iCloud·파일 백업 형식은 그대로 유지
  5. Android 자동 백업 규칙에 DB 파일 포함 여부 확인 (`plugins/withAndroidBackupRules.js`는 database 영역을 이미 포함)

## 디자인 개선 (2026-12-30) — 저장·백업·알림·잠금 로직은 바꾸지 않음
- [x] 보조 글씨 대비를 4.5:1 이상으로 (`textSecondary`, `textMuted`, `accentCoralDark`)
- [x] 홈 하단 버튼이 성구 카드를 가리던 문제, 편집 화면 예시 성구(개역개정 표현), 기록 요약 카드 정렬
- [x] 말씀 글꼴: 고운돋움(SIL OFL 1.1)의 획을 fonttools + skia-pathops로 22/1000em 굵게 만든 `assets/fonts/SolsolDodum-Medium.ttf`(약 10MB, 라이선스 `assets/fonts/OFL.txt`). 나눔명조 → 감자꽃체 → 고운돋움 → 조금 굵게
- [x] 열매 그림 계절 표현: 일기 그림은 봄 벚꽃·여름 열매·가을 단풍잎·겨울 눈꽃(`components/FruitShape.tsx`). 배경은 봄 새·꽃잎, 여름 강한 햇살·나무 그늘, 가을 단풍·낙엽, 겨울 눈 쌓인 나무·내리는 눈·불 켜진 오두막. 다크 모드는 밤하늘. 움직임은 `components/SeasonParticles.tsx`(기기의 "동작 줄이기"가 켜져 있으면 멈춤). 새싹 단계는 초록 유지, 위젯과 위젯 미리보기에는 적용 안 함
- [x] 홈·기록 화면 당겨서 새로고침(`hooks/usePullRefresh.ts`): 일기와 iCloud 상태를 다시 읽음. 오늘의 성구는 유지
- [x] 홈·기록·설정 화면 위쪽에 계절 색을 은은하게(`components/SeasonScreen.tsx`). 성경·일기 쓰기 화면은 읽기 편하도록 그대로
- [x] 글자 크기 12·13·15·17·20·26 중심, 굵기는 한 단계씩 낮춤
- [x] 홈 상단 정리(설정 위치, "함께한 지 N일"), 나무 아래 정보 3줄, 위젯 미리보기는 설정으로 이동, "Lv." 표기 제거(위젯 자체는 그대로)
- [x] 성경: 본문 안 중복 제목 제거, 선택 표시를 왼쪽 세로줄+옅은 바탕으로, 절 번호 여백 축소
- [x] 기록: 월별 구분, 아이콘 정리 / 편집: 카드 안 카드 제거
- [x] 다크 모드: 휴대폰 설정을 따름. 색은 `constants/theme.ts`의 라이트·다크 팔레트, 화면에서는 `useColors()`와 `makeStyles()` 사용. 스플래시 다크 배경, 형광펜 다크 색
- [x] 계절별 나무: 한국 시간 달 기준(3~5월 꽃잎, 6~8월 기본, 9~11월 단풍빛, 12~2월 눈) — `utils/season.ts`, `constants/seasons.ts`, `components/SeasonDecor.tsx`. 저장하지 않음
- [x] 검증: tsc·lint 통과, 성경·형광펜 모의 테스트 20개 통과, 웹 빌드로 라이트·다크 화면 확인
- [ ] 실기기 확인: 다크 모드 전환(설정·잠금·PIN 화면 포함), 명조체 표시, 토스트, Android
- [ ] 홈 화면 위젯은 아직 라이트 색·계절 없는 그림 (위젯 이미지를 다시 만들어야 함)

## 아이폰 Expo Go 테스트 (2026-12-21)
- 통과: 일기 작성·수정·삭제, 재실행 후 보존, 나무 5단계 성장, 앱 잠금 전체(작성 화면·일기 팝업 위 잠금, 앱 전환 화면 가림, 5회 실패 제한, 휴대폰 잠금으로 복구, 해제 시 PIN 확인), 리마인더 수신, 잠금 상태에서 알림 탭, 하단 탭·상단 안전 영역
- 수정: 작성 화면에서 키보드가 저장 버튼을 가림 → iOS 시트 모달에서 `KeyboardAvoidingView`가 높이를 잘못 계산해 생긴 문제. `hooks/useKeyboardHeight.ts`로 키보드 높이를 직접 반영 (재확인 필요)
- Expo Go 한계로 판단: 알림 권한 창이 안 뜸(Expo Go가 이미 권한 보유), 알림을 누르면 Expo Go만 열림(프로젝트 실행 후에는 작성 화면으로 이동) → 개발 빌드에서 다시 확인
- 미확인: 큰 글자 크기, Face ID, 홈 화면 위젯
- 개발 빌드는 Apple Developer 멤버십 상태 문제로 보류(Apple 지원에 문의함)

## 검증 결과 (2026-12-18, Phase 2)
- `npx tsc --noEmit`, `npx expo lint` — **통과** (에러 0건)
- `npx expo export --platform all` — **통과** (iOS, Android, 웹 번들)
- `npx expo prebuild` — **통과** (위젯 타깃, 권한, App Group 생성 확인)
- 위젯 레이아웃을 `expo-widgets` 런타임에서 iOS/Android 각각 렌더링 — **통과**
- 저장소·잠금·리마인더·위젯 타임라인 로직 테스트 13건 — **통과** (임시 스크립트, 네이티브 모듈은 모의 객체)
- 웹 브라우저에서 PIN 등록·잠금·복구, 알림 시간 변경, 데이터 손상 흐름 확인 — **통과** (네이티브 모듈은 모의 객체)
- **미확인:** 네이티브 컴파일과 실기기 동작(위젯 표시, 실제 알림 수신, 생체인증, 모달 위 잠금 화면)

## 검증 결과 (2026-12-18, Phase 1)
- `npx tsc --noEmit` — **통과** (에러 0건)
- `npx expo lint` — **통과** (에러 0건, 경고 0건)
- `npx expo export --platform web` — **통과** (3,047 모듈 정상 번들링 확인)

---

## 향후 계획
- [ ] 개발 빌드로 실기기 확인 (위젯, 알림, 생체인증)
- [ ] 클라우드 백업 및 복원
- [x] 앱 아이콘·스플래시·Android 적응형 아이콘·파비콘을 4번 v2 시안(올리브 가지 확대·줄기 보강·웜 베이지 `#F0E7D8` 배경, 1024×1024 PNG)으로 적용 (2026-12-21, `assets/images`, `app.json`). `assets/expo.icon`은 더 이상 쓰지 않음. 아이콘 2차 수정본(가지 확대, 베이지 배경) 반영. Android 전경은 원형 마스크 안전 영역에 맞게 82%로 축소, 스플래시는 배경을 투명하게 처리(앱 배경과 경계 없음), 흑백(테마) 아이콘은 새 실루엣으로 재생성. 스플래시 이미지 너비 200
- [x] 기록 화면 테스트 도구를 개발 빌드(`__DEV__`)에서만 표시 (2026-12-21)
- [x] 일기 백업: iCloud 자동 백업 + Android 자동 백업 + 파일 내보내기·가져오기 (2026-12-21, 아래 참고)
- [x] 하단 탭 이름 잘림: 아이폰 실기기에서는 정상 (웹에서만 발생)
- [x] 성경 전체 보기 (개역한글, 2026-12-30)
- [ ] 성경 검색 + 일기 SQLite DB 옮기기 (위 "다음 단계 계획" 참고)
