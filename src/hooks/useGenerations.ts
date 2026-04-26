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
