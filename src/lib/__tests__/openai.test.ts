import { describe, it, expect } from 'vitest';
import { normalizeUsage } from '../openai';

describe('normalizeUsage', () => {
  it('reads input_tokens_details.text_tokens / image_tokens and output_tokens', () => {
    const raw = {
      input_tokens: 100,
      input_tokens_details: { text_tokens: 30, image_tokens: 70 },
      output_tokens: 500,
    };
    expect(normalizeUsage(raw)).toEqual({
      inputTextTokens: 30,
      inputImageTokens: 70,
      outputImageTokens: 500,
    });
  });

  it('falls back to 0s when details are missing', () => {
    expect(normalizeUsage({ input_tokens: 100, output_tokens: 200 })).toEqual({
      inputTextTokens: 100,
      inputImageTokens: 0,
      outputImageTokens: 200,
    });
  });

  it('returns zeros when usage is undefined', () => {
    expect(normalizeUsage(undefined)).toEqual({
      inputTextTokens: 0,
      inputImageTokens: 0,
      outputImageTokens: 0,
    });
  });
});
