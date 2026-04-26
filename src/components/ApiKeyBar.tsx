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
