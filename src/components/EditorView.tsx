import { useEffect, useState } from 'react';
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
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!loading) {
      setElapsedMs(0);
      return;
    }
    const start = performance.now();
    setElapsedMs(0);
    const id = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 100);
    return () => window.clearInterval(id);
  }, [loading]);

  const canGenerate =
    apiKey.trim().length > 0 && prompt.trim().length > 0 && files.length > 0 && !loading;

  return (
    <div className="flex h-full flex-col gap-8 overflow-y-auto bg-app-bg px-10 py-8">
      <div>
        <span className="label-eyebrow">구도 · 001</span>
        <h2 className="mt-2 font-display italic text-4xl leading-none text-app-text">
          새 이미지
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
          placeholder="원하는 구도를 설명해주세요…"
        />
      </section>

      <section className="grid grid-cols-2 gap-px bg-app-border">
        <div className="flex items-baseline justify-between bg-app-bg px-1 py-2">
          <label htmlFor="quality" className="label-eyebrow">
            품질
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
            크기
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
          <span className="label-eyebrow text-app-danger mr-2">오류</span>
          {error}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-app-border pt-6">
        <span className="font-display italic text-app-muted">
          {loading ? (
            <>
              현상 중…{' '}
              <span className="font-mono not-italic text-app-text">
                {(elapsedMs / 1000).toFixed(1)}s
              </span>
            </>
          ) : (
            '준비되면 시작하세요'
          )}
        </span>
        <button
          type="button"
          disabled={!canGenerate}
          onClick={() => onGenerate({ prompt, referenceImages: files, quality, size })}
          className="btn-slab"
        >
          {loading ? `생성 중 ${(elapsedMs / 1000).toFixed(1)}s` : '생성하기'}
        </button>
      </div>
    </div>
  );
}
