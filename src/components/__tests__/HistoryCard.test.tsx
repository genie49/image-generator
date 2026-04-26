import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HistoryCard } from '../HistoryCard';
import type { GenerationRecord } from '../../lib/types';

function makeRecord(overrides: Partial<GenerationRecord> = {}): GenerationRecord {
  return {
    id: 'r1',
    createdAt: 1700000000000,
    prompt: 'a charming otter holding a flower',
    quality: 'auto',
    size: 'auto',
    referenceImages: [new Blob(['r'], { type: 'image/png' })],
    resultImage: new Blob(['x'], { type: 'image/png' }),
    durationMs: 1234,
    usage: { inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 },
    costUsd: 0.05,
    ...overrides,
  };
}

describe('HistoryCard', () => {
  it('renders prompt and meta info', () => {
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText(/charming otter/i)).toBeInTheDocument();
  });

  it('calls onSelect when card body is clicked', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={onSelect} onDelete={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /charming otter/i }));
    expect(onSelect).toHaveBeenCalledWith('r1');
  });

  it('calls onDelete (and not onSelect) when delete button is clicked', async () => {
    const onDelete = vi.fn();
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<HistoryCard record={makeRecord()} selected={false} onSelect={onSelect} onDelete={onDelete} />);
    await user.click(screen.getByRole('button', { name: /삭제/ }));
    expect(onDelete).toHaveBeenCalledWith('r1');
    expect(onSelect).not.toHaveBeenCalled();
  });
});
