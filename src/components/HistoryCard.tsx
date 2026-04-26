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
