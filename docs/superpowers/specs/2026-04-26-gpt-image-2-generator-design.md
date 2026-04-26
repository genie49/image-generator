# gpt-image-2 이미지 편집 SPA — 설계 문서

작성일: 2026-04-26

## 목적

OpenAI `gpt-image-2` 모델의 이미지 편집(Image Edits) 기능을 사용해, 사용자가 1개 이상의 레퍼런스 이미지와 텍스트 프롬프트를 입력하면 새 이미지를 생성해 주는 단일 페이지 React 웹 앱을 만든다. 백엔드 없이 브라우저에서 OpenAI API를 직접 호출하며, 모든 생성 결과는 브라우저 로컬(IndexedDB)에 저장한다.

## 범위 / 비범위

**범위**
- 레퍼런스 이미지 + 프롬프트 입력으로 단발성 이미지 편집 호출
- 생성 결과를 IndexedDB에 영구 저장
- 좌측 사이드바에서 최신순 히스토리 조회 및 삭제
- 결과 항목 클릭 시 read-only 조회
- 생성에 걸린 시간(ms)과 비용(USD) 표시
- 이미지 quality / size 옵션 노출

**비범위 (YAGNI)**
- 멀티턴 편집(이전 결과를 다시 편집하는 흐름)
- 마스크 편집
- API 키 영구 저장
- 이미지 변형(variations) 엔드포인트
- 클라우드 동기화 / 백엔드 / 인증
- 다국어, 다크모드 토글
- moderation, output_format, output_compression, input_fidelity 등 고급 옵션

## 사용자 흐름

1. 사용자가 사이트에 접속한다. 상단에 OpenAI API 키 입력 필드가 보이고, 아직 입력하지 않았으면 생성 버튼은 비활성 상태다.
2. API 키를 입력한다. 키는 React 메모리(state)에만 살아 있으며 새로고침하면 사라진다.
3. 1장 이상의 레퍼런스 이미지를 업로드하고, 프롬프트를 작성하고, quality와 size를 고른다.
4. "Generate" 버튼을 누른다. 호출 동안 로딩 상태가 표시된다.
5. 응답을 받으면:
   - 결과 이미지, 프롬프트, 레퍼런스 이미지들, 걸린 시간, 비용, quality/size, 생성 시각이 IndexedDB에 저장된다.
   - 화면이 자동으로 read-only `ResultView`로 전환되고, 좌측 리스트 최상단에도 새 항목이 추가된다.
6. 다시 만들고 싶으면 "새로 만들기" 버튼을 누른다. 입력 폼이 비어 있는 상태로 돌아간다.
7. 좌측 리스트에서 과거 항목을 클릭하면 동일한 read-only 화면이 나온다.
8. 좌측 카드에 마우스를 올리면 우측 상단에 삭제 버튼이 나타난다. 클릭하면 IndexedDB에서 해당 레코드가 삭제된다.

## 아키텍처

순수 SPA. 백엔드 없음. OpenAI 호출은 브라우저에서 `dangerouslyAllowBrowser: true` 옵션으로 직접 수행한다.

```
App
├─ Sidebar
│   └─ HistoryList (IndexedDB → 최신순 cursor)
│       └─ HistoryCard[]  (호버 시 우상단 삭제 X)
└─ MainPanel
    ├─ ApiKeyBar (메모리 state, 저장 안 함)
    └─ Mode 분기
        ├─ EditorView         — mode === 'new'
        │   ├─ ReferenceImagesUploader
        │   ├─ PromptTextarea
        │   ├─ QualitySelect / SizeSelect
        │   └─ GenerateButton
        └─ ResultView (read-only) — mode === selectedId
            ├─ ResultImage
            ├─ MetaBar (⏱ duration · $ cost · quality · size · createdAt)
            ├─ PromptDisplay
            ├─ ReferenceImagesDisplay
            └─ NewButton ("새로 만들기")
```

`App.tsx` 단 한 군데에서 `mode: 'new' | { type: 'view', id: string }` 형태의 상태만 관리한다. 전역 상태 라이브러리는 쓰지 않는다.

## 데이터 모델

```ts
type Quality = 'low' | 'medium' | 'high' | 'auto';
type SizeOption = 'auto' | '1024x1024' | '1536x1024' | '1024x1536';

type GenerationRecord = {
  id: string;                  // uuid v4
  createdAt: number;           // Date.now()
  prompt: string;
  quality: Quality;
  size: SizeOption;
  referenceImages: Blob[];     // 업로드한 원본 (PNG/JPEG/WebP)
  resultImage: Blob;           // PNG (gpt-image-2 기본)
  durationMs: number;          // 호출 직전 → 응답 직후
  usage: {
    inputTextTokens: number;
    inputImageTokens: number;
    outputImageTokens: number;
  };
  costUsd: number;             // usage × 단가 합계
};
```

## IndexedDB 스키마

`idb` 라이브러리 사용. DB명 `gpt-image-2-gen`, 버전 1.

**Object Store: `generations`**
- keyPath: `id`
- index: `createdAt` (역순 cursor로 리스트 조회)
- record 그대로 저장. Blob은 IndexedDB가 네이티브 지원.

**CRUD API (`src/lib/db.ts`)**
- `putGeneration(record: GenerationRecord): Promise<void>`
- `listGenerations(): Promise<GenerationRecord[]>` — `createdAt` desc
- `getGeneration(id: string): Promise<GenerationRecord | undefined>`
- `deleteGeneration(id: string): Promise<void>`

이미지 표시는 `URL.createObjectURL(blob)`로 변환하고 컴포넌트 unmount 시 `revokeObjectURL`로 해제한다 (`useObjectUrl` 훅으로 캡슐화).

## OpenAI 호출

`openai` npm 패키지의 `images.edit`을 직접 호출한다.

```ts
const result = await client.images.edit({
  model: 'gpt-image-2',
  image: referenceImages,        // File[] / Blob[]
  prompt,
  quality,                        // 'auto' 가능
  size,                           // 'auto' 가능
});
```

응답에서:
- `result.data[0].b64_json` → base64 → Blob 변환
- `result.usage` → 토큰 카운트 추출

`dangerouslyAllowBrowser: true`가 필요하다 (사용자가 자기 키를 직접 입력하므로 의도된 패턴).

## 비용 계산

```ts
// src/lib/pricing.ts
// 단가: USD per 1,000,000 tokens
// 출처: OpenAI 공식 pricing 페이지 기준 (구현 시 최종 확인하여 박는다)
export const PRICING = {
  inputText: 5.00,
  inputImage: 10.00,
  outputImage: 40.00,
};

export function computeCost(usage: GenerationRecord['usage']): number {
  return (
    (usage.inputTextTokens   * PRICING.inputText   +
     usage.inputImageTokens  * PRICING.inputImage  +
     usage.outputImageTokens * PRICING.outputImage) / 1_000_000
  );
}
```

OpenAI 응답의 `usage` 필드명은 SDK 버전에 따라 약간 다를 수 있으므로 `lib/openai.ts`에서 정규화한다 (`input_tokens_details.text_tokens`, `input_tokens_details.image_tokens`, `output_tokens` 매핑).

UI 표기: `⏱ 12.3s · $0.187`. 좌측 카드에도 같은 포맷으로 작게 표기.

## 컴포넌트 / 파일 구조

```
src/
  main.tsx
  App.tsx                 # mode 분기, OpenAI client 인스턴스화
  components/
    Sidebar.tsx
    HistoryCard.tsx       # 호버 시 삭제 X 버튼
    EditorView.tsx
    ResultView.tsx
    ApiKeyBar.tsx
    ReferenceImagesUploader.tsx
    MetaBar.tsx           # duration · cost · quality · size
  lib/
    db.ts                 # IndexedDB CRUD (idb 래퍼)
    openai.ts             # 호출 + usage 정규화
    pricing.ts            # 단가 상수, computeCost
    types.ts              # GenerationRecord, Quality, SizeOption
    blob.ts               # base64 ↔ Blob 헬퍼
  hooks/
    useGenerations.ts     # listGenerations + 삭제 mutation
    useObjectUrl.ts       # Blob → URL 라이프사이클
  index.css               # Tailwind directives
  vite-env.d.ts
index.html
package.json
tsconfig.json
vite.config.ts
tailwind.config.js
postcss.config.js
```

각 컴포넌트는 props로만 통신한다.

## 에러 처리

| 상황                          | 처리                                               |
| ----------------------------- | -------------------------------------------------- |
| API 키 누락                   | 생성 버튼 disabled + 안내 문구                     |
| 레퍼런스 이미지 0장           | 생성 버튼 disabled                                 |
| 프롬프트 빈 문자열            | 생성 버튼 disabled                                 |
| OpenAI 호출 실패              | 에러 메시지 inline 표시, 폼 유지(재시도 가능), DB 저장 X |
| IndexedDB quota 초과          | 토스트로 안내, 가장 오래된 항목 삭제 제안 (자동 삭제 X) |
| 잘못된 파일 업로드 (이미지 X) | 업로드 즉시 reject + 안내                          |

## UI / UX 규칙

- 좌우 2-column 레이아웃. 사이드바 폭은 고정(예: 320px), 메인은 flex.
- HistoryCard: 썸네일(결과 이미지) + 프롬프트 1~2줄 ellipsis + 메타바. 호버 시 우상단에 X 버튼 페이드인.
- 결과 화면(ResultView)은 모든 입력 컴포넌트가 read-only(또는 비활성화)된 표시 전용 화면이다.
- "새로 만들기" 버튼은 ResultView 어디서나 잘 보이는 곳(예: 우상단 또는 결과 이미지 아래)에 둔다.
- Tailwind 사용. 디자인 토큰은 기본값으로 시작 (커스텀 팔레트 도입은 비범위).

## 테스트 전략

- **`lib/db.ts`**: `fake-indexeddb`로 put/list/get/delete CRUD 단위 테스트.
- **`lib/pricing.ts`**: `computeCost(usage)`가 정확한 USD를 반환하는지 단위 테스트.
- **`lib/openai.ts`**: usage 정규화 함수 단위 테스트 (다양한 응답 모양 mock).
- **컴포넌트**: vitest + `@testing-library/react`로 핵심 플로우 1~2개.
  - 생성 버튼 disabled/enabled 토글
  - 카드 호버 → 삭제 버튼 → 클릭 시 리스트에서 사라짐
- 실제 OpenAI 호출은 테스트하지 않는다 (수동 QA).

## 보안 / 프라이버시

- API 키는 React state에만 저장한다. localStorage / sessionStorage / IndexedDB 어디에도 쓰지 않는다.
- 새로고침 시 키가 사라진다는 점을 ApiKeyBar에 명시한다.
- 키는 OpenAI API 호출 외에는 어디에도 전송하지 않는다.

## 확장 여지 (지금 만들지 않는다)

- 마스크 편집 추가
- 멀티턴 편집 (`previous_response_id`)
- 결과 이미지 다운로드 버튼
- 카드 즐겨찾기 / 태그
- 검색 / 필터

## 의존성 (예정)

- `react`, `react-dom`
- `vite`, `@vitejs/plugin-react`
- `typescript`
- `tailwindcss`, `postcss`, `autoprefixer`
- `openai` (공식 SDK)
- `idb` (IndexedDB 래퍼)
- `uuid`
- 개발: `vitest`, `@testing-library/react`, `fake-indexeddb`, `@types/*`
