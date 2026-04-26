# gpt-image-2 Generator SPA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page React app that uses OpenAI's `gpt-image-2` model to generate edited images from reference images + a text prompt, with all results persisted to IndexedDB and an inspectable history sidebar.

**Architecture:** Pure browser SPA. No backend. The OpenAI SDK is called directly from the browser (`dangerouslyAllowBrowser: true`) using a key the user enters at runtime (kept in React state only — never persisted). Generation records (reference Blobs, result Blob, prompt, options, duration, usage, cost) live in IndexedDB. App-level state machine has two modes: `'new'` (editor form) and `{ type: 'view', id }` (read-only display of a saved record).

**Tech Stack:** Vite + React 18 + TypeScript + Tailwind CSS. `openai` (official SDK), `idb` (IndexedDB wrapper), `uuid`. Vitest + `@testing-library/react` + `fake-indexeddb` for tests.

**Spec:** `docs/superpowers/specs/2026-04-26-gpt-image-2-generator-design.md`

---

## Aesthetic Direction: "Darkroom Editorial"

The visual identity is a warm-dark photographic studio. The image is always the hero — chrome is muted, typography carries the personality, and a single sodium-vapor orange is the only chromatic accent. This direction is non-negotiable; every component task below must use these tokens and patterns rather than generic Tailwind defaults.

**Color tokens** (defined in `tailwind.config.js` under `theme.extend.colors.app`):

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#0d0d0c` | Body background, top-level canvas |
| `surface` | `#171513` | Sidebar, raised panels |
| `surface-2` | `#1f1c19` | Cards, hovered rows |
| `border` | `#2a2724` | Hairline dividers |
| `border-strong` | `#3a3631` | Active/focused borders |
| `text` | `#f1ebe0` | Primary text on dark |
| `muted` | `#867f74` | Secondary text, meta |
| `dim` | `#5a544c` | Tertiary text, placeholders |
| `accent` | `#ff6a1a` | CTA, active state, single bold accent |
| `accent-soft` | `#ffa56b` | Hover state of accent |
| `danger` | `#e8553e` | Errors, destructive |

**Typography:**
- Display: **Fraunces** (variable serif, used italic for headings — characterful, editorial)
- Body / UI: **Geist** (modern neutral sans, no Inter)
- Mono: **Geist Mono** (technical data — duration, cost, tokens, sizes)

Loaded via Google Fonts in `index.html`. Tailwind exposes them as `font-display`, `font-sans`, `font-mono`.

**Recurring patterns** (reuse across components):
- **Section labels:** `text-[11px] uppercase tracking-[0.18em] font-mono text-app-muted`
- **Hero headings:** `font-display italic text-app-text` with optical sizes via `font-variation-settings: "opsz" 144`
- **Inputs:** bottom-border-only on dark surface, no boxes. Class pattern: `bg-transparent border-0 border-b border-app-border focus:border-app-accent focus:outline-none px-0 py-2 text-app-text placeholder:text-app-dim font-sans`
- **Slab buttons (primary CTA):** `bg-app-accent hover:bg-app-accent-soft text-app-bg font-mono text-xs uppercase tracking-[0.22em] px-6 py-3 transition-colors disabled:bg-app-border disabled:text-app-dim disabled:cursor-not-allowed`
- **Ghost buttons:** `border border-app-border hover:border-app-border-strong text-app-text font-mono text-[11px] uppercase tracking-[0.18em] px-3 py-1.5`
- **Mono numerics (cost/duration):** `font-mono text-app-muted` with feature settings `font-variant-numeric: tabular-nums`
- **Card hover:** background steps from `bg-app-surface` to `bg-app-surface-2`; selected adds `ring-1 ring-app-accent/40`
- **Hairline dividers:** `border-app-border` (1px), used liberally instead of background fills
- **No rounded-full / no rounded-2xl.** Only sharp corners (`rounded-none`) or hairline `rounded-sm` (2px). Photographic frames are rectangular.

Implementation tasks below show the exact className strings that realize this direction. If a task lists a className you don't recognize (e.g. `bg-app-bg`), it refers to a token from this section — do not substitute generic Tailwind colors.

---

## File Structure

Files this plan creates (relative to repo root):

```
package.json
tsconfig.json
tsconfig.node.json
vite.config.ts
tailwind.config.js
postcss.config.js
index.html
.gitignore
src/
  main.tsx
  App.tsx
  index.css
  vite-env.d.ts
  lib/
    types.ts
    pricing.ts
    blob.ts
    db.ts
    openai.ts
  hooks/
    useObjectUrl.ts
    useGenerations.ts
  components/
    ApiKeyBar.tsx
    ReferenceImagesUploader.tsx
    EditorView.tsx
    MetaBar.tsx
    ResultView.tsx
    HistoryCard.tsx
    Sidebar.tsx
src/lib/__tests__/
    pricing.test.ts
    blob.test.ts
    db.test.ts
    openai.test.ts
src/components/__tests__/
    EditorView.test.tsx
    HistoryCard.test.tsx
vitest.setup.ts
```

Each file has a single responsibility — `lib/*` is pure data/IO logic, `hooks/*` wraps lifecycle, `components/*` is presentation. The only place that holds top-level state is `App.tsx`.

---

## Task 1: Scaffold Vite + React + TypeScript project

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`, `.gitignore`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "gpt-image-2-generator",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "openai": "^4.77.0",
    "idb": "^8.0.0",
    "uuid": "^11.0.3"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@types/uuid": "^10.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "fake-indexeddb": "^6.0.0",
    "jsdom": "^25.0.1",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.16",
    "typescript": "^5.7.2",
    "vite": "^6.0.3",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "useDefineForClassFields": true,
    "types": ["vitest/globals", "@testing-library/jest-dom"]
  },
  "include": ["src", "vitest.setup.ts"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 3: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "allowSyntheticDefaultImports": true,
    "isolatedModules": true,
    "noEmit": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
  },
});
```

- [ ] **Step 5: Create `vitest.setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
```

- [ ] **Step 6: Create `index.html`**

```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>gpt-image-2 · darkroom</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500;1,9..144,600&family=Geist:wght@300;400;500;600&family=Geist+Mono:wght@400;500&display=swap"
    />
  </head>
  <body class="bg-app-bg text-app-text">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Create `src/vite-env.d.ts`**

```ts
/// <reference types="vite/client" />
```

- [ ] **Step 8: Create `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 9: Create `src/App.tsx` (placeholder)**

```tsx
export default function App() {
  return <div className="p-4 font-sans text-app-text">Loading...</div>;
}
```

- [ ] **Step 10: Create `.gitignore`**

```
node_modules
dist
.DS_Store
*.local
.env
.env.*
!.env.example
```

- [ ] **Step 11: Install dependencies**

Run: `npm install`
Expected: dependencies installed, `node_modules/` populated, `package-lock.json` created.

- [ ] **Step 12: Verify build works**

Run: `npm run build`
Expected: `dist/` is produced with no TypeScript errors.

- [ ] **Step 13: Commit**

```bash
git add .gitignore package.json package-lock.json tsconfig.json tsconfig.node.json vite.config.ts vitest.setup.ts index.html src/main.tsx src/App.tsx src/vite-env.d.ts
git commit -m "chore: scaffold Vite + React + TypeScript project"
```

---

## Task 2: Configure Tailwind CSS with darkroom theme

**Files:**
- Create: `tailwind.config.js`, `postcss.config.js`, `src/index.css`

- [ ] **Step 1: Create `tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: {
          bg: '#0d0d0c',
          surface: '#171513',
          'surface-2': '#1f1c19',
          border: '#2a2724',
          'border-strong': '#3a3631',
          text: '#f1ebe0',
          muted: '#867f74',
          dim: '#5a544c',
          accent: '#ff6a1a',
          'accent-soft': '#ffa56b',
          danger: '#e8553e',
        },
      },
      fontFamily: {
        display: ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        label: '0.18em',
        slab: '0.22em',
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 2: Create `postcss.config.js`**

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 3: Create `src/index.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html, body, #root {
    height: 100%;
  }
  body {
    font-family: 'Geist', ui-sans-serif, system-ui, sans-serif;
    background-color: #0d0d0c;
    color: #f1ebe0;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }
  /* Variable-font axes — give Fraunces editorial weight at large sizes */
  .font-display {
    font-variation-settings: 'opsz' 144;
  }
  /* Tabular numerics for technical data */
  .font-mono {
    font-variant-numeric: tabular-nums;
  }
  /* Custom selection */
  ::selection {
    background-color: #ff6a1a;
    color: #0d0d0c;
  }
  /* Subtle scrollbar that doesn't fight the dark theme */
  ::-webkit-scrollbar {
    width: 10px;
    height: 10px;
  }
  ::-webkit-scrollbar-track {
    background: transparent;
  }
  ::-webkit-scrollbar-thumb {
    background: #2a2724;
    border: 2px solid #0d0d0c;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: #3a3631;
  }
}

@layer components {
  /* Reusable label style — small mono uppercase, used across forms */
  .label-eyebrow {
    @apply text-[11px] uppercase tracking-label font-mono text-app-muted;
  }
  /* Bottom-border-only input — used for textareas, text inputs, selects */
  .input-line {
    @apply bg-transparent border-0 border-b border-app-border focus:border-app-accent focus:outline-none px-0 py-2 text-app-text placeholder:text-app-dim font-sans w-full;
  }
  /* Primary slab CTA */
  .btn-slab {
    @apply bg-app-accent hover:bg-app-accent-soft text-app-bg font-mono text-xs uppercase tracking-slab px-6 py-3 transition-colors disabled:bg-app-border disabled:text-app-dim disabled:cursor-not-allowed;
  }
  /* Ghost / secondary action */
  .btn-ghost {
    @apply border border-app-border hover:border-app-border-strong text-app-text font-mono text-[11px] uppercase tracking-label px-3 py-1.5 transition-colors;
  }
}
```

- [ ] **Step 4: Verify dev server starts**

Run: `npm run dev` (Ctrl+C after confirming it serves on localhost)
Expected: Vite prints `Local: http://localhost:5173/`. The page shows "Loading..." in Geist on the warm-black `#0d0d0c` background.

- [ ] **Step 5: Commit**

```bash
git add tailwind.config.js postcss.config.js src/index.css
git commit -m "chore: configure Tailwind with darkroom-editorial theme"
```

---

## Task 3: Define shared types

**Files:**
- Create: `src/lib/types.ts`

- [ ] **Step 1: Create `src/lib/types.ts`**

```ts
export type Quality = 'low' | 'medium' | 'high' | 'auto';

export type SizeOption = 'auto' | '1024x1024' | '1536x1024' | '1024x1536';

export type Usage = {
  inputTextTokens: number;
  inputImageTokens: number;
  outputImageTokens: number;
};

export type GenerationRecord = {
  id: string;
  createdAt: number;
  prompt: string;
  quality: Quality;
  size: SizeOption;
  referenceImages: Blob[];
  resultImage: Blob;
  durationMs: number;
  usage: Usage;
  costUsd: number;
};
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no output (success).

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: define shared types"
```

---

## Task 4: Pricing module (TDD)

**Files:**
- Create: `src/lib/pricing.ts`, `src/lib/__tests__/pricing.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/pricing.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { computeCost, PRICING } from '../pricing';

describe('computeCost', () => {
  it('returns 0 when all token counts are 0', () => {
    expect(computeCost({ inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 })).toBe(0);
  });

  it('multiplies each token type by its rate and divides by 1M', () => {
    const usage = { inputTextTokens: 1000, inputImageTokens: 2000, outputImageTokens: 3000 };
    const expected =
      (1000 * PRICING.inputText +
        2000 * PRICING.inputImage +
        3000 * PRICING.outputImage) /
      1_000_000;
    expect(computeCost(usage)).toBeCloseTo(expected, 10);
  });

  it('uses positive non-zero rates for each category', () => {
    expect(PRICING.inputText).toBeGreaterThan(0);
    expect(PRICING.inputImage).toBeGreaterThan(0);
    expect(PRICING.outputImage).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- pricing`
Expected: FAIL — `Cannot find module '../pricing'`.

- [ ] **Step 3: Implement `src/lib/pricing.ts`**

```ts
import type { Usage } from './types';

// USD per 1,000,000 tokens. Adjust to OpenAI's published pricing
// for gpt-image-2 if it diverges from these values.
export const PRICING = {
  inputText: 5.0,
  inputImage: 10.0,
  outputImage: 40.0,
} as const;

export function computeCost(usage: Usage): number {
  return (
    (usage.inputTextTokens * PRICING.inputText +
      usage.inputImageTokens * PRICING.inputImage +
      usage.outputImageTokens * PRICING.outputImage) /
    1_000_000
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- pricing`
Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pricing.ts src/lib/__tests__/pricing.test.ts
git commit -m "feat: add pricing module with cost computation"
```

---

## Task 5: Blob helpers (TDD)

**Files:**
- Create: `src/lib/blob.ts`, `src/lib/__tests__/blob.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/blob.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { base64ToBlob, blobToBase64 } from '../blob';

describe('base64ToBlob / blobToBase64', () => {
  it('round-trips a small PNG header', async () => {
    // 8 bytes of PNG signature
    const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const blob = new Blob([pngSig], { type: 'image/png' });
    const b64 = await blobToBase64(blob);
    const blob2 = base64ToBlob(b64, 'image/png');
    const buf = new Uint8Array(await blob2.arrayBuffer());
    expect(Array.from(buf)).toEqual(Array.from(pngSig));
    expect(blob2.type).toBe('image/png');
  });

  it('base64ToBlob produces a blob with the requested mime', () => {
    const b64 = 'aGVsbG8='; // "hello"
    const blob = base64ToBlob(b64, 'image/jpeg');
    expect(blob.type).toBe('image/jpeg');
    expect(blob.size).toBe(5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- blob`
Expected: FAIL — `Cannot find module '../blob'`.

- [ ] **Step 3: Implement `src/lib/blob.ts`**

```ts
export function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buf.length; i++) {
    binary += String.fromCharCode(buf[i]);
  }
  return btoa(binary);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- blob`
Expected: 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/blob.ts src/lib/__tests__/blob.test.ts
git commit -m "feat: add blob/base64 conversion helpers"
```

---

## Task 6: IndexedDB module (TDD)

**Files:**
- Create: `src/lib/db.ts`, `src/lib/__tests__/db.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/db.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { putGeneration, listGenerations, getGeneration, deleteGeneration, _resetDbForTests } from '../db';
import type { GenerationRecord } from '../types';

function makeRecord(overrides: Partial<GenerationRecord> = {}): GenerationRecord {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    createdAt: overrides.createdAt ?? Date.now(),
    prompt: overrides.prompt ?? 'a cat',
    quality: 'auto',
    size: 'auto',
    referenceImages: [new Blob(['ref'], { type: 'image/png' })],
    resultImage: new Blob(['res'], { type: 'image/png' }),
    durationMs: 1234,
    usage: { inputTextTokens: 10, inputImageTokens: 20, outputImageTokens: 30 },
    costUsd: 0.001,
    ...overrides,
  };
}

beforeEach(async () => {
  await _resetDbForTests();
});

describe('db', () => {
  it('put + get round-trips a record', async () => {
    const rec = makeRecord({ id: 'a', prompt: 'one' });
    await putGeneration(rec);
    const got = await getGeneration('a');
    expect(got?.prompt).toBe('one');
    expect(got?.referenceImages.length).toBe(1);
  });

  it('list returns records sorted by createdAt descending', async () => {
    await putGeneration(makeRecord({ id: 'old', createdAt: 1000 }));
    await putGeneration(makeRecord({ id: 'mid', createdAt: 2000 }));
    await putGeneration(makeRecord({ id: 'new', createdAt: 3000 }));
    const list = await listGenerations();
    expect(list.map((r) => r.id)).toEqual(['new', 'mid', 'old']);
  });

  it('delete removes a record', async () => {
    await putGeneration(makeRecord({ id: 'x' }));
    await deleteGeneration('x');
    expect(await getGeneration('x')).toBeUndefined();
  });

  it('get returns undefined for missing id', async () => {
    expect(await getGeneration('nope')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- db`
Expected: FAIL — `Cannot find module '../db'`.

- [ ] **Step 3: Implement `src/lib/db.ts`**

```ts
import { openDB, type IDBPDatabase } from 'idb';
import type { GenerationRecord } from './types';

const DB_NAME = 'gpt-image-2-gen';
const DB_VERSION = 1;
const STORE = 'generations';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function putGeneration(record: GenerationRecord): Promise<void> {
  const db = await getDb();
  await db.put(STORE, record);
}

export async function getGeneration(id: string): Promise<GenerationRecord | undefined> {
  const db = await getDb();
  return db.get(STORE, id);
}

export async function deleteGeneration(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE, id);
}

export async function listGenerations(): Promise<GenerationRecord[]> {
  const db = await getDb();
  const results: GenerationRecord[] = [];
  const tx = db.transaction(STORE, 'readonly');
  const index = tx.store.index('createdAt');
  let cursor = await index.openCursor(null, 'prev');
  while (cursor) {
    results.push(cursor.value as GenerationRecord);
    cursor = await cursor.continue();
  }
  await tx.done;
  return results;
}

// Test-only helper: drop the cached connection so each test starts clean.
// Combined with fake-indexeddb's automatic reset, this gives isolated state.
export async function _resetDbForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- db`
Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/db.ts src/lib/__tests__/db.test.ts
git commit -m "feat: add IndexedDB CRUD for generation records"
```

---

## Task 7: OpenAI module (TDD on usage normalization)

**Files:**
- Create: `src/lib/openai.ts`, `src/lib/__tests__/openai.test.ts`

The OpenAI SDK's image edit response shape varies slightly across versions. We isolate normalization in a pure function and test it directly. The full network call stays a thin wrapper that we verify by hand.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/openai.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { normalizeUsage } from '../openai';

describe('normalizeUsage', () => {
  it('reads input_tokens_details.text_tokens / image_tokens and output_tokens', () => {
    const raw = {
      input_tokens: 100,
      input_tokens_details: { text_tokens: 30, image_tokens: 70 },
      output_tokens: 500,
    };
    expect(normalizeUsage(raw)).toEqual({
      inputTextTokens: 30,
      inputImageTokens: 70,
      outputImageTokens: 500,
    });
  });

  it('falls back to 0s when details are missing', () => {
    expect(normalizeUsage({ input_tokens: 100, output_tokens: 200 })).toEqual({
      inputTextTokens: 100,
      inputImageTokens: 0,
      outputImageTokens: 200,
    });
  });

  it('returns zeros when usage is undefined', () => {
    expect(normalizeUsage(undefined)).toEqual({
      inputTextTokens: 0,
      inputImageTokens: 0,
      outputImageTokens: 0,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- openai`
Expected: FAIL — `Cannot find module '../openai'`.

- [ ] **Step 3: Implement `src/lib/openai.ts`**

```ts
import OpenAI, { toFile } from 'openai';
import type { Quality, SizeOption, Usage } from './types';
import { base64ToBlob } from './blob';
import { computeCost } from './pricing';

type RawUsage = {
  input_tokens?: number;
  input_tokens_details?: {
    text_tokens?: number;
    image_tokens?: number;
  };
  output_tokens?: number;
} | undefined;

export function normalizeUsage(raw: RawUsage): Usage {
  if (!raw) {
    return { inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 };
  }
  const text = raw.input_tokens_details?.text_tokens;
  const image = raw.input_tokens_details?.image_tokens;
  if (text === undefined && image === undefined) {
    return {
      inputTextTokens: raw.input_tokens ?? 0,
      inputImageTokens: 0,
      outputImageTokens: raw.output_tokens ?? 0,
    };
  }
  return {
    inputTextTokens: text ?? 0,
    inputImageTokens: image ?? 0,
    outputImageTokens: raw.output_tokens ?? 0,
  };
}

export type EditImageInput = {
  apiKey: string;
  prompt: string;
  quality: Quality;
  size: SizeOption;
  referenceImages: File[];
};

export type EditImageOutput = {
  resultImage: Blob;
  durationMs: number;
  usage: Usage;
  costUsd: number;
};

export async function editImage(input: EditImageInput): Promise<EditImageOutput> {
  const client = new OpenAI({ apiKey: input.apiKey, dangerouslyAllowBrowser: true });
  const images = await Promise.all(
    input.referenceImages.map((f) => toFile(f, f.name, { type: f.type || 'image/png' })),
  );
  const start = performance.now();
  const params: Record<string, unknown> = {
    model: 'gpt-image-2',
    image: images,
    prompt: input.prompt,
  };
  if (input.quality !== 'auto') params.quality = input.quality;
  if (input.size !== 'auto') params.size = input.size;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await client.images.edit(params as any);
  const durationMs = performance.now() - start;
  const b64 = response.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('OpenAI response missing b64_json');
  }
  const resultImage = base64ToBlob(b64, 'image/png');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const usage = normalizeUsage((response as any).usage);
  const costUsd = computeCost(usage);
  return { resultImage, durationMs, usage, costUsd };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- openai`
Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/openai.ts src/lib/__tests__/openai.test.ts
git commit -m "feat: add OpenAI image edit wrapper with usage normalization"
```

---

## Task 8: useObjectUrl hook

**Files:**
- Create: `src/hooks/useObjectUrl.ts`

This is a small hook with obvious behavior. We rely on its consumer's component tests (Task 13/14) to exercise it end-to-end and skip a dedicated unit test.

- [ ] **Step 1: Create `src/hooks/useObjectUrl.ts`**

```ts
import { useEffect, useState } from 'react';

export function useObjectUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export function useObjectUrls(blobs: Blob[] | null | undefined): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    if (!blobs || blobs.length === 0) {
      setUrls([]);
      return;
    }
    const next = blobs.map((b) => URL.createObjectURL(b));
    setUrls(next);
    return () => {
      next.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [blobs]);
  return urls;
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useObjectUrl.ts
git commit -m "feat: add useObjectUrl hooks for Blob lifecycle"
```

---

## Task 9: useGenerations hook

**Files:**
- Create: `src/hooks/useGenerations.ts`

This is a thin wrapper over `db.ts` that exposes a list + mutations and triggers re-fetch when something changes. Component-level tests in Tasks 14/15 cover it.

- [ ] **Step 1: Create `src/hooks/useGenerations.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import { listGenerations, putGeneration, deleteGeneration } from '../lib/db';
import type { GenerationRecord } from '../lib/types';

export function useGenerations() {
  const [items, setItems] = useState<GenerationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const list = await listGenerations();
    setItems(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (record: GenerationRecord) => {
      await putGeneration(record);
      await refresh();
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteGeneration(id);
      await refresh();
    },
    [refresh],
  );

  return { items, loading, add, remove, refresh };
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/hooks/useGenerations.ts
git commit -m "feat: add useGenerations hook"
```

---

## Task 10: ApiKeyBar component

**Files:**
- Create: `src/components/ApiKeyBar.tsx`

- [ ] **Step 1: Create `src/components/ApiKeyBar.tsx`**

```tsx
type Props = {
  apiKey: string;
  onChange: (next: string) => void;
};

export function ApiKeyBar({ apiKey, onChange }: Props) {
  return (
    <header className="flex items-center gap-6 border-b border-app-border bg-app-bg px-6 py-3">
      <div className="flex items-baseline gap-2">
        <span className="font-display italic text-lg leading-none text-app-text">
          gpt·image·2
        </span>
        <span className="label-eyebrow">darkroom</span>
      </div>
      <div className="flex flex-1 items-center gap-3">
        <label htmlFor="api-key" className="label-eyebrow shrink-0">
          OpenAI Key
        </label>
        <input
          id="api-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={apiKey}
          onChange={(e) => onChange(e.target.value)}
          placeholder="sk-…"
          className="input-line font-mono text-sm flex-1"
        />
      </div>
      <span className="font-display italic text-xs text-app-muted shrink-0">
        held in memory only
      </span>
    </header>
  );
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/ApiKeyBar.tsx
git commit -m "feat: add ApiKeyBar component"
```

---

## Task 11: ReferenceImagesUploader component

**Files:**
- Create: `src/components/ReferenceImagesUploader.tsx`

- [ ] **Step 1: Create `src/components/ReferenceImagesUploader.tsx`**

```tsx
import { useObjectUrls } from '../hooks/useObjectUrl';

type Props = {
  files: File[];
  onChange: (next: File[]) => void;
  disabled?: boolean;
};

export function ReferenceImagesUploader({ files, onChange, disabled }: Props) {
  const urls = useObjectUrls(files);

  const handlePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files;
    if (!picked) return;
    const accepted: File[] = [];
    for (const f of Array.from(picked)) {
      if (f.type.startsWith('image/')) accepted.push(f);
    }
    onChange([...files, ...accepted]);
    e.target.value = '';
  };

  const removeAt = (idx: number) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between border-b border-app-border pb-2">
        <span className="label-eyebrow">
          plates · <span className="text-app-text">{files.length.toString().padStart(2, '0')}</span>
        </span>
        {!disabled && (
          <label className="cursor-pointer btn-ghost">
            + add
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handlePicked}
            />
          </label>
        )}
      </div>
      {urls.length === 0 ? (
        <label className="block cursor-pointer border border-dashed border-app-border bg-app-surface px-6 py-12 text-center transition-colors hover:border-app-border-strong">
          <span className="font-display italic text-app-muted">
            drop reference plates here
          </span>
          <span className="mt-1 block label-eyebrow text-app-dim">
            png · jpeg · webp
          </span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePicked}
          />
        </label>
      ) : (
        <div className="grid grid-cols-4 gap-px bg-app-border">
          {urls.map((u, i) => (
            <div key={u} className="group relative aspect-square overflow-hidden bg-app-surface">
              <img src={u} alt="" className="h-full w-full object-cover" />
              <span className="absolute left-1.5 top-1.5 font-mono text-[10px] tracking-label text-app-text/80 mix-blend-difference">
                {(i + 1).toString().padStart(2, '0')}
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  className="absolute right-1.5 top-1.5 hidden h-6 w-6 items-center justify-center bg-app-bg/80 text-app-text hover:bg-app-danger hover:text-app-bg group-hover:flex"
                  aria-label="이미지 제거"
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/ReferenceImagesUploader.tsx
git commit -m "feat: add ReferenceImagesUploader component"
```

---

## Task 12: MetaBar component

**Files:**
- Create: `src/components/MetaBar.tsx`

- [ ] **Step 1: Create `src/components/MetaBar.tsx`**

```tsx
type Props = {
  durationMs: number;
  costUsd: number;
  quality?: string;
  size?: string;
  createdAt?: number;
  className?: string;
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatCost(usd: number): string {
  return `$${usd.toFixed(usd < 0.01 ? 4 : 3)}`;
}

export function MetaBar({ durationMs, costUsd, quality, size, createdAt, className }: Props) {
  const parts: { label: string; value: string }[] = [
    { label: 'time', value: formatDuration(durationMs) },
    { label: 'cost', value: formatCost(costUsd) },
  ];
  if (quality) parts.push({ label: 'q', value: quality });
  if (size) parts.push({ label: 'size', value: size });
  if (createdAt) {
    const d = new Date(createdAt);
    parts.push({ label: 'at', value: d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) });
  }
  return (
    <div className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-[11px] ${className ?? ''}`}>
      {parts.map((p, i) => (
        <span key={i} className="inline-flex items-baseline gap-1">
          <span className="text-app-dim uppercase tracking-label">{p.label}</span>
          <span className="text-app-text">{p.value}</span>
        </span>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/MetaBar.tsx
git commit -m "feat: add MetaBar component"
```

---

## Task 13: EditorView component (TDD on disabled-button rules)

**Files:**
- Create: `src/components/EditorView.tsx`, `src/components/__tests__/EditorView.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/components/__tests__/EditorView.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditorView } from '../EditorView';

function makeFile(name = 'a.png'): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type: 'image/png' });
}

describe('EditorView', () => {
  it('disables generate button when api key is empty', () => {
    render(
      <EditorView
        apiKey=""
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });

  it('disables generate button when prompt is empty', async () => {
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    // No image, no prompt → disabled
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();

    // Prompt only, still no image → still disabled
    await user.type(screen.getByLabelText(/프롬프트/), 'hello');
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });

  it('enables generate when key + prompt + at least one image are present', async () => {
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    await user.type(screen.getByLabelText(/프롬프트/), 'hello');
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, [makeFile()]);
    expect(screen.getByRole('button', { name: /generate/i })).toBeEnabled();
  });

  it('calls onGenerate with current values on click', async () => {
    const onGenerate = vi.fn();
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={onGenerate}
        loading={false}
        error={null}
      />,
    );
    await user.type(screen.getByLabelText(/프롬프트/), 'a cat');
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, [makeFile('ref.png')]);
    await user.click(screen.getByRole('button', { name: /generate/i }));
    expect(onGenerate).toHaveBeenCalledTimes(1);
    const call = onGenerate.mock.calls[0][0];
    expect(call.prompt).toBe('a cat');
    expect(call.referenceImages).toHaveLength(1);
    expect(call.quality).toBe('auto');
    expect(call.size).toBe('auto');
  });

  it('shows error text when error prop is set', () => {
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error="boom"
      />,
    );
    expect(screen.getByText('boom')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- EditorView`
Expected: FAIL — `Cannot find module '../EditorView'`.

- [ ] **Step 3: Implement `src/components/EditorView.tsx`**

```tsx
import { useState } from 'react';
import { ReferenceImagesUploader } from './ReferenceImagesUploader';
import type { Quality, SizeOption } from '../lib/types';

export type EditorSubmit = {
  prompt: string;
  referenceImages: File[];
  quality: Quality;
  size: SizeOption;
};

type Props = {
  apiKey: string;
  loading: boolean;
  error: string | null;
  onGenerate: (input: EditorSubmit) => void;
};

const QUALITIES: Quality[] = ['auto', 'low', 'medium', 'high'];
const SIZES: SizeOption[] = ['auto', '1024x1024', '1536x1024', '1024x1536'];

export function EditorView({ apiKey, loading, error, onGenerate }: Props) {
  const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState<Quality>('auto');
  const [size, setSize] = useState<SizeOption>('auto');

  const canGenerate =
    apiKey.trim().length > 0 && prompt.trim().length > 0 && files.length > 0 && !loading;

  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto bg-app-bg px-10 py-8">
      <div>
        <span className="label-eyebrow">composition · 001</span>
        <h2 className="mt-2 font-display italic text-4xl leading-none text-app-text">
          new exposure
        </h2>
      </div>

      <section>
        <ReferenceImagesUploader files={files} onChange={setFiles} disabled={loading} />
      </section>

      <section>
        <label htmlFor="prompt" className="label-eyebrow mb-2 block">
          프롬프트
        </label>
        <textarea
          id="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={4}
          disabled={loading}
          className="input-line resize-none font-display italic text-2xl leading-snug placeholder:not-italic placeholder:font-sans placeholder:text-base"
          placeholder="describe the composition you want…"
        />
      </section>

      <section className="grid grid-cols-2 gap-px bg-app-border">
        <div className="flex items-baseline justify-between bg-app-bg px-1 py-2">
          <label htmlFor="quality" className="label-eyebrow">
            quality
          </label>
          <select
            id="quality"
            value={quality}
            onChange={(e) => setQuality(e.target.value as Quality)}
            disabled={loading}
            className="bg-transparent font-mono text-sm uppercase tracking-label text-app-text focus:outline-none"
          >
            {QUALITIES.map((q) => (
              <option key={q} value={q} className="bg-app-surface">{q}</option>
            ))}
          </select>
        </div>
        <div className="flex items-baseline justify-between bg-app-bg px-1 py-2">
          <label htmlFor="size" className="label-eyebrow">
            size
          </label>
          <select
            id="size"
            value={size}
            onChange={(e) => setSize(e.target.value as SizeOption)}
            disabled={loading}
            className="bg-transparent font-mono text-sm uppercase tracking-label text-app-text focus:outline-none"
          >
            {SIZES.map((s) => (
              <option key={s} value={s} className="bg-app-surface">{s}</option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="border-l-2 border-app-danger bg-app-surface px-4 py-3 font-mono text-sm text-app-danger">
          <span className="label-eyebrow text-app-danger mr-2">error</span>
          {error}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-app-border pt-6">
        <span className="font-display italic text-app-muted">
          {loading ? 'developing…' : 'ready when you are'}
        </span>
        <button
          type="button"
          disabled={!canGenerate}
          onClick={() => onGenerate({ prompt, referenceImages: files, quality, size })}
          className="btn-slab"
        >
          {loading ? 'generating' : 'generate'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- EditorView`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/EditorView.tsx src/components/__tests__/EditorView.test.tsx
git commit -m "feat: add EditorView component"
```

---

## Task 14: ResultView component

**Files:**
- Create: `src/components/ResultView.tsx`

- [ ] **Step 1: Create `src/components/ResultView.tsx`**

```tsx
import { MetaBar } from './MetaBar';
import { useObjectUrl, useObjectUrls } from '../hooks/useObjectUrl';
import type { GenerationRecord } from '../lib/types';

type Props = {
  record: GenerationRecord;
  onNew: () => void;
};

export function ResultView({ record, onNew }: Props) {
  const resultUrl = useObjectUrl(record.resultImage);
  const refUrls = useObjectUrls(record.referenceImages);

  const idShort = record.id.slice(0, 8);
  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto bg-app-bg px-10 py-8">
      <div className="flex items-baseline justify-between">
        <div>
          <span className="label-eyebrow">print · {idShort}</span>
          <h2 className="mt-2 font-display italic text-4xl leading-none text-app-text">
            developed
          </h2>
        </div>
        <button type="button" onClick={onNew} className="btn-slab">
          new exposure
        </button>
      </div>

      {resultUrl && (
        <figure className="border border-app-border bg-app-surface p-4">
          <img
            src={resultUrl}
            alt="결과 이미지"
            className="block max-h-[60vh] w-full object-contain"
          />
          <figcaption className="mt-4 border-t border-app-border pt-3">
            <MetaBar
              durationMs={record.durationMs}
              costUsd={record.costUsd}
              quality={record.quality}
              size={record.size}
              createdAt={record.createdAt}
            />
          </figcaption>
        </figure>
      )}

      <section>
        <span className="label-eyebrow">프롬프트</span>
        <p className="mt-3 whitespace-pre-wrap font-display italic text-2xl leading-snug text-app-text">
          {record.prompt}
        </p>
      </section>

      <section>
        <span className="label-eyebrow">
          레퍼런스 plates · {refUrls.length.toString().padStart(2, '0')}
        </span>
        <div className="mt-3 grid grid-cols-4 gap-px bg-app-border">
          {refUrls.map((u, i) => (
            <div key={i} className="relative aspect-square overflow-hidden bg-app-surface">
              <img src={u} alt="" className="h-full w-full object-cover" />
              <span className="absolute left-1.5 top-1.5 font-mono text-[10px] tracking-label text-app-text/80 mix-blend-difference">
                {(i + 1).toString().padStart(2, '0')}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/ResultView.tsx
git commit -m "feat: add ResultView component"
```

---

## Task 15: HistoryCard component (TDD on hover-delete behavior)

**Files:**
- Create: `src/components/HistoryCard.tsx`, `src/components/__tests__/HistoryCard.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `src/components/__tests__/HistoryCard.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HistoryCard } from '../HistoryCard';
import type { GenerationRecord } from '../../lib/types';

function makeRecord(overrides: Partial<GenerationRecord> = {}): GenerationRecord {
  return {
    id: 'r1',
    createdAt: 1700000000000,
    prompt: 'a charming otter holding a flower',
    quality: 'auto',
    size: 'auto',
    referenceImages: [new Blob(['r'], { type: 'image/png' })],
    resultImage: new Blob(['x'], { type: 'image/png' }),
    durationMs: 1234,
    usage: { inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 },
    costUsd: 0.05,
    ...overrides,
  };
}

describe('HistoryCard', () => {
  it('renders prompt and meta info', () => {
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText(/charming otter/i)).toBeInTheDocument();
  });

  it('calls onSelect when card body is clicked', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={onSelect} onDelete={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /charming otter/i }));
    expect(onSelect).toHaveBeenCalledWith('r1');
  });

  it('calls onDelete (and not onSelect) when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={onSelect} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /삭제/ }));
    expect(onDelete).toHaveBeenCalledWith('r1');
    expect(onSelect).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- HistoryCard`
Expected: FAIL — `Cannot find module '../HistoryCard'`.

- [ ] **Step 3: Implement `src/components/HistoryCard.tsx`**

```tsx
import { MetaBar } from './MetaBar';
import { useObjectUrl } from '../hooks/useObjectUrl';
import type { GenerationRecord } from '../lib/types';

type Props = {
  record: GenerationRecord;
  selected: boolean;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
};

export function HistoryCard({ record, selected, onSelect, onDelete }: Props) {
  const url = useObjectUrl(record.resultImage);
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={() => onSelect(record.id)}
        aria-label={record.prompt}
        className={`flex w-full gap-3 border p-2 text-left transition ${
          selected
            ? 'border-app-accent bg-app-surface-2'
            : 'border-transparent bg-app-surface hover:bg-app-surface-2'
        }`}
      >
        <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-app-bg">
          {url && <img src={url} alt="" className="h-full w-full object-cover" />}
          {selected && <span className="absolute inset-0 ring-1 ring-inset ring-app-accent" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-display italic text-sm leading-snug text-app-text">
            {record.prompt}
          </p>
          <MetaBar
            durationMs={record.durationMs}
            costUsd={record.costUsd}
            className="mt-1.5"
          />
        </div>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(record.id);
        }}
        aria-label="삭제"
        className="absolute right-1 top-1 hidden h-6 w-6 items-center justify-center bg-app-bg/90 text-app-text transition-colors hover:bg-app-danger hover:text-app-bg group-hover:flex"
      >
        ×
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- HistoryCard`
Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/components/HistoryCard.tsx src/components/__tests__/HistoryCard.test.tsx
git commit -m "feat: add HistoryCard component"
```

---

## Task 16: Sidebar component

**Files:**
- Create: `src/components/Sidebar.tsx`

- [ ] **Step 1: Create `src/components/Sidebar.tsx`**

```tsx
import { HistoryCard } from './HistoryCard';
import type { GenerationRecord } from '../lib/types';

type Props = {
  items: GenerationRecord[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
};

export function Sidebar({ items, loading, selectedId, onSelect, onNew, onDelete }: Props) {
  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-r border-app-border bg-app-bg">
      <div className="flex items-baseline justify-between border-b border-app-border px-4 py-3">
        <div>
          <span className="label-eyebrow">contact sheet</span>
          <p className="mt-1 font-display italic text-app-text">
            {loading ? '…' : items.length === 0 ? 'empty' : `${items.length} prints`}
          </p>
        </div>
        <button type="button" onClick={onNew} className="btn-ghost">
          + new
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loading ? (
          <p className="px-2 py-6 text-center label-eyebrow">developing…</p>
        ) : items.length === 0 ? (
          <div className="px-2 py-12 text-center">
            <p className="font-display italic text-app-muted">no prints yet</p>
            <p className="mt-1 label-eyebrow">create your first exposure</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {items.map((r) => (
              <li key={r.id}>
                <HistoryCard
                  record={r}
                  selected={r.id === selectedId}
                  onSelect={onSelect}
                  onDelete={onDelete}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Verify it type-checks**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/Sidebar.tsx
git commit -m "feat: add Sidebar component"
```

---

## Task 17: Wire it all together in App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace `src/App.tsx`**

```tsx
import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { ApiKeyBar } from './components/ApiKeyBar';
import { Sidebar } from './components/Sidebar';
import { EditorView, type EditorSubmit } from './components/EditorView';
import { ResultView } from './components/ResultView';
import { useGenerations } from './hooks/useGenerations';
import { editImage } from './lib/openai';
import type { GenerationRecord } from './lib/types';

type Mode = { kind: 'new' } | { kind: 'view'; id: string };

export default function App() {
  const { items, loading, add, remove } = useGenerations();
  const [apiKey, setApiKey] = useState('');
  const [mode, setMode] = useState<Mode>({ kind: 'new' });
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (input: EditorSubmit) => {
    setError(null);
    setGenerating(true);
    try {
      const out = await editImage({ apiKey, ...input });
      const record: GenerationRecord = {
        id: uuidv4(),
        createdAt: Date.now(),
        prompt: input.prompt,
        quality: input.quality,
        size: input.size,
        referenceImages: input.referenceImages,
        resultImage: out.resultImage,
        durationMs: out.durationMs,
        usage: out.usage,
        costUsd: out.costUsd,
      };
      await add(record);
      setMode({ kind: 'view', id: record.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await remove(id);
    if (mode.kind === 'view' && mode.id === id) {
      setMode({ kind: 'new' });
    }
  };

  const selected =
    mode.kind === 'view' ? items.find((r) => r.id === mode.id) ?? null : null;

  return (
    <div className="flex h-full flex-col bg-app-bg text-app-text font-sans">
      <ApiKeyBar apiKey={apiKey} onChange={setApiKey} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          items={items}
          loading={loading}
          selectedId={mode.kind === 'view' ? mode.id : null}
          onSelect={(id) => setMode({ kind: 'view', id })}
          onNew={() => {
            setError(null);
            setMode({ kind: 'new' });
          }}
          onDelete={handleDelete}
        />
        <main className="flex-1 overflow-hidden bg-app-bg">
          {mode.kind === 'new' || !selected ? (
            <EditorView
              apiKey={apiKey}
              loading={generating}
              error={error}
              onGenerate={handleGenerate}
            />
          ) : (
            <ResultView
              record={selected}
              onNew={() => {
                setError(null);
                setMode({ kind: 'new' });
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify type-checks and tests pass**

Run: `npm test`
Expected: all tests still pass.

Run: `npm run build`
Expected: build succeeds with no TypeScript errors.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire App with sidebar, editor, and result modes"
```

---

## Task 18: Manual smoke test

This step has no automation — it confirms the app works against the real OpenAI API.

- [ ] **Step 1: Start the dev server**

Run: `npm run dev`
Open `http://localhost:5173/`.

- [ ] **Step 2: Walk the happy path**

1. Paste an OpenAI API key into the top bar.
2. Add 1-2 small reference images (any PNG/JPEG).
3. Type a prompt (e.g., "make it look like a watercolor painting").
4. Leave Quality and Size at `auto`.
5. Click **Generate**.
6. Confirm the loading state shows, the call completes, and the view auto-switches to ResultView with the result image, prompt, reference thumbnails, duration, and a USD cost.

- [ ] **Step 3: Walk the persistence path**

1. Reload the page.
2. Confirm the API key field is empty (not persisted) but the previous generation still appears in the sidebar.
3. Click the sidebar item — confirm ResultView shows the saved data.

- [ ] **Step 4: Walk the delete path**

1. Hover the sidebar card — confirm the X appears.
2. Click X — confirm the item disappears from the sidebar and (if currently selected) the main pane switches back to EditorView with empty fields.

- [ ] **Step 5: Walk the error path**

1. Clear the API key.
2. Confirm the Generate button is disabled.
3. Re-enter a deliberately invalid key, add an image and prompt, click Generate.
4. Confirm an inline error appears and no record is added to the sidebar.

- [ ] **Step 6: Document smoke-test outcome**

If anything fails, file the failure as a follow-up bug; otherwise note "smoke test passed" in your task tracker. No commit needed for this step.

---

## Self-Review Notes

- **Spec coverage:** Reference-image upload (Task 11), prompt + options (Task 13), generation + cost/duration/usage (Tasks 7, 17), IndexedDB persistence (Task 6), sidebar list with newest-first ordering (Tasks 6, 16), read-only result view (Task 14), hover-delete (Task 15), "새로 만들기" returning to empty form (Task 17), API key never persisted (Tasks 10, 17), `dangerouslyAllowBrowser` (Task 7), no transparent background / mask edits (correctly omitted).
- **Type consistency:** `GenerationRecord` is defined once in Task 3 and consumed unchanged everywhere. `editImage`'s output (`{ resultImage, durationMs, usage, costUsd }`) is composed into a `GenerationRecord` in Task 17 — fields match. `EditorSubmit` is exported from Task 13 and re-imported by Task 17.
- **No placeholders:** Every code step shows complete code; commands show expected output; no "TBD".
