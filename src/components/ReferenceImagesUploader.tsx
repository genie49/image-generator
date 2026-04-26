import { useState } from 'react';
import { useObjectUrls } from '../hooks/useObjectUrl';

type Props = {
  files: File[];
  onChange: (next: File[]) => void;
  disabled?: boolean;
};

export function ReferenceImagesUploader({ files, onChange, disabled }: Props) {
  const urls = useObjectUrls(files);
  const [dragOver, setDragOver] = useState(false);

  const acceptFiles = (incoming: FileList | File[] | null | undefined) => {
    if (!incoming) return;
    const accepted: File[] = [];
    for (const f of Array.from(incoming)) {
      if (f.type.startsWith('image/')) accepted.push(f);
    }
    if (accepted.length > 0) onChange([...files, ...accepted]);
  };

  const handlePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    acceptFiles(e.target.files);
    e.target.value = '';
  };

  const removeAt = (idx: number) => {
    onChange(files.filter((_, i) => i !== idx));
  };

  const onDragOver = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    if (!dragOver) setDragOver(true);
  };
  const onDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragOver(false);
  };
  const onDrop = (e: React.DragEvent) => {
    if (disabled) return;
    e.preventDefault();
    setDragOver(false);
    acceptFiles(e.dataTransfer.files);
  };

  return (
    <div onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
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
        <label
          className={`block cursor-pointer border border-dashed bg-app-surface px-6 py-12 text-center transition-colors ${
            dragOver
              ? 'border-app-accent bg-app-surface-2'
              : 'border-app-border hover:border-app-border-strong'
          }`}
        >
          <span className="font-display italic text-app-muted">
            {dragOver ? 'release to add' : 'drop reference plates here'}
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
        <div
          className={`grid grid-cols-4 gap-px transition-colors ${
            dragOver ? 'bg-app-accent' : 'bg-app-border'
          }`}
        >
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
