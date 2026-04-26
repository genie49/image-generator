import type { Usage } from './types';

// USD per 1,000,000 tokens. Adjust to OpenAI's published pricing
// for gpt-image-2 if it diverges from these values.
export const PRICING = {
  inputText: 5.0,
  inputImage: 10.0,
  outputImage: 40.0,
} as const;

export function computeCost(usage: Usage): number {
  return (
    (usage.inputTextTokens * PRICING.inputText +
      usage.inputImageTokens * PRICING.inputImage +
      usage.outputImageTokens * PRICING.outputImage) /
    1_000_000
  );
}
