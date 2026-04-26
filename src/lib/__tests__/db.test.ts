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
