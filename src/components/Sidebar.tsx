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
          <span className="label-eyebrow">콘택트 시트</span>
          <p className="mt-1 font-display italic text-app-text">
            {loading ? '…' : items.length === 0 ? '비어 있음' : `${items.length}장의 프린트`}
          </p>
        </div>
        <button type="button" onClick={onNew} className="btn-ghost">
          + 새 작업
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loading ? (
          <p className="px-2 py-6 text-center label-eyebrow">현상 중…</p>
        ) : items.length === 0 ? (
          <div className="px-2 py-12 text-center">
            <p className="font-display italic text-app-muted">아직 프린트가 없습니다</p>
            <p className="mt-1 label-eyebrow">첫 이미지를 만들어보세요</p>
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
