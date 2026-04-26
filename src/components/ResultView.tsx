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
