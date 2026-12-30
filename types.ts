export interface Point {
  x: number;
  y: number;
}

export type AspectRatio = '1:1' | '4:3' | '3:4' | '16:9' | '9:16' | '21:9' | '2:3' | '3:2' | 'custom';
export type ImageResolution = '1K' | '2K' | '4K';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropData {
  base64: string; // Base64 representation of the cropped image
  rect: CropRect; // Coordinates and dimensions of the crop on the original image
}

export interface EnhancedVersion {
  id: string;
  url: string;
  prompt: string;
  resolution: ImageResolution;
  aspectRatio: AspectRatio;
  timestamp: number;
}

export interface SourceImageItem {
  id: string;
  name: string;
  url: string;
  base64: string;
  mimeType: string;
  label?: string; // e.g. "Primary Face (Subject 1)", "Secondary Reference (Subject 2)", "Background / Scene", "Style Reference"
}

export interface MultiImageState {
  images: SourceImageItem[];
  prompt: string;
  aspectRatio: AspectRatio;
  resolution: ImageResolution;
  enhancedUrl: string | null;
  history: EnhancedVersion[];
  currentVersionIndex: number;
}

export interface ImageState {
  originalUrl: string;
  originalBase64: string;
  mimeType: string;
  currentCrop: CropData | null; // Stores the currently selected crop for enhancement
  enhancedUrl: string | null;
  history?: EnhancedVersion[];
  currentVersionIndex?: number;
}

export type AppMode = 'SINGLE_ENHANCE' | 'MULTI_SYNTHESIS';

export enum AppStep {
  IDLE = 'IDLE',
  SELECTING = 'SELECTING',
  MULTI_SETUP = 'MULTI_SETUP',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT'
}

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
