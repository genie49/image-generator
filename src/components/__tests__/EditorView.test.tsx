import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditorView } from '../EditorView';

function makeFile(name = 'a.png'): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type: 'image/png' });
}

describe('EditorView', () => {
  it('disables generate button when api key is empty', () => {
    render(
      <EditorView
        apiKey=""
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });

  it('disables generate button when prompt is empty', async () => {
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    // No image, no prompt → disabled
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();

    // Prompt only, still no image → still disabled
    await user.type(screen.getByLabelText(/프롬프트/), 'hello');
    expect(screen.getByRole('button', { name: /generate/i })).toBeDisabled();
  });

  it('enables generate when key + prompt + at least one image are present', async () => {
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error={null}
      />,
    );
    await user.type(screen.getByLabelText(/프롬프트/), 'hello');
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, [makeFile()]);
    expect(screen.getByRole('button', { name: /generate/i })).toBeEnabled();
  });

  it('calls onGenerate with current values on click', async () => {
    const onGenerate = vi.fn();
    const user = userEvent.setup();
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={onGenerate}
        loading={false}
        error={null}
      />,
    );
    await user.type(screen.getByLabelText(/프롬프트/), 'a cat');
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, [makeFile('ref.png')]);
    await user.click(screen.getByRole('button', { name: /generate/i }));
    expect(onGenerate).toHaveBeenCalledTimes(1);
    const call = onGenerate.mock.calls[0][0];
    expect(call.prompt).toBe('a cat');
    expect(call.referenceImages).toHaveLength(1);
    expect(call.quality).toBe('auto');
    expect(call.size).toBe('auto');
  });

  it('shows error text when error prop is set', () => {
    render(
      <EditorView
        apiKey="sk-test"
        onGenerate={vi.fn()}
        loading={false}
        error="boom"
      />,
    );
    expect(screen.getByText('boom')).toBeInTheDocument();
  });
});
