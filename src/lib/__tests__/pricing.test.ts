import { describe, it, expect } from 'vitest';
import { computeCost, PRICING } from '../pricing';

describe('computeCost', () => {
  it('returns 0 when all token counts are 0', () => {
    expect(computeCost({ inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 })).toBe(0);
  });

  it('multiplies each token type by its rate and divides by 1M', () => {
    const usage = { inputTextTokens: 1000, inputImageTokens: 2000, outputImageTokens: 3000 };
    const expected =
      (1000 * PRICING.inputText +
        2000 * PRICING.inputImage +
        3000 * PRICING.outputImage) /
      1_000_000;
    expect(computeCost(usage)).toBeCloseTo(expected, 10);
  });

  it('uses positive non-zero rates for each category', () => {
    expect(PRICING.inputText).toBeGreaterThan(0);
    expect(PRICING.inputImage).toBeGreaterThan(0);
    expect(PRICING.outputImage).toBeGreaterThan(0);
  });
});
