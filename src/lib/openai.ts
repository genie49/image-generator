import OpenAI, { toFile } from 'openai';
import type { Quality, SizeOption, Usage } from './types';
import { base64ToBlob } from './blob';
import { computeCost } from './pricing';

type RawUsage = {
  input_tokens?: number;
  input_tokens_details?: {
    text_tokens?: number;
    image_tokens?: number;
  };
  output_tokens?: number;
} | undefined;

export function normalizeUsage(raw: RawUsage): Usage {
  if (!raw) {
    return { inputTextTokens: 0, inputImageTokens: 0, outputImageTokens: 0 };
  }
  const text = raw.input_tokens_details?.text_tokens;
  const image = raw.input_tokens_details?.image_tokens;
  if (text === undefined && image === undefined) {
    return {
      inputTextTokens: raw.input_tokens ?? 0,
      inputImageTokens: 0,
      outputImageTokens: raw.output_tokens ?? 0,
    };
  }
  return {
    inputTextTokens: text ?? 0,
    inputImageTokens: image ?? 0,
    outputImageTokens: raw.output_tokens ?? 0,
  };
}

export type EditImageInput = {
  apiKey: string;
  prompt: string;
  quality: Quality;
  size: SizeOption;
  referenceImages: File[];
};

export type EditImageOutput = {
  resultImage: Blob;
  durationMs: number;
  usage: Usage;
  costUsd: number;
};

export async function editImage(input: EditImageInput): Promise<EditImageOutput> {
  const client = new OpenAI({ apiKey: input.apiKey, dangerouslyAllowBrowser: true });
  const images = await Promise.all(
    input.referenceImages.map((f) => toFile(f, f.name, { type: f.type || 'image/png' })),
  );
  const start = performance.now();
  const params: Record<string, unknown> = {
    model: 'gpt-image-2',
    image: images,
    prompt: input.prompt,
  };
  if (input.quality !== 'auto') params.quality = input.quality;
  if (input.size !== 'auto') params.size = input.size;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await client.images.edit(params as any);
  const durationMs = performance.now() - start;
  const b64 = response.data?.[0]?.b64_json;
  if (!b64) {
    throw new Error('OpenAI response missing b64_json');
  }
  const resultImage = base64ToBlob(b64, 'image/png');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const usage = normalizeUsage((response as any).usage);
  const costUsd = computeCost(usage);
  return { resultImage, durationMs, usage, costUsd };
}
