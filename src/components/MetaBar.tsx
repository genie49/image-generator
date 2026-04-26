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
  if (usd < 1) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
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
