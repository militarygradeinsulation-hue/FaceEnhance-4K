import { AspectRatio, ImageResolution, CropData, SourceImageItem } from '../types';

export const enhanceFace = async (
  cropData: CropData,
  config: { aspectRatio: AspectRatio; resolution: ImageResolution; prompt?: string },
  retryCount = 0
): Promise<string> => {
  const response = await fetch('/api/enhance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cropData, config, retryCount }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Enhancement failed");
  }
  return data.resultUrl;
};

export const editAndRefineFace = async (
  imageBase64OrUrl: string,
  editInstruction: string,
  config: { aspectRatio: AspectRatio; resolution: ImageResolution },
  retryCount = 0
): Promise<string> => {
  const response = await fetch('/api/refine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64OrUrl, editInstruction, config, retryCount }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Refinement failed");
  }
  return data.resultUrl;
};

export const synthesizeMultipleImages = async (
  images: SourceImageItem[],
  synthesisPrompt: string,
  config: { aspectRatio: AspectRatio; resolution: ImageResolution },
  retryCount = 0
): Promise<string> => {
  const response = await fetch('/api/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ images, synthesisPrompt, config, retryCount }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Multi-image synthesis failed");
  }
  return data.resultUrl;
};
