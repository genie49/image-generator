export type Quality = 'low' | 'medium' | 'high' | 'auto';

export type SizeOption = 'auto' | '1024x1024' | '1536x1024' | '1024x1536';

export type Usage = {
  inputTextTokens: number;
  inputImageTokens: number;
  outputImageTokens: number;
};

export type GenerationRecord = {
  id: string;
  createdAt: number;
  prompt: string;
  quality: Quality;
  size: SizeOption;
  referenceImages: Blob[];
  resultImage: Blob;
  durationMs: number;
  usage: Usage;
  costUsd: number;
};
