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
    if (generating) return;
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
