import { Modality } from "@google/genai";

export enum AppMode {
  CHAT = 'CHAT',
  LIVE = 'LIVE',
  IMAGE_GEN = 'IMAGE_GEN',
  IMAGE_EDIT = 'IMAGE_EDIT',
  TTS = 'TTS',
  CODE_BUILDER = 'CODE_BUILDER'
}

export enum ChatModelType {
  PRO_THINKING = 'PRO_THINKING', // gemini-3-pro-preview (Thinking)
  FLASH_SEARCH = 'FLASH_SEARCH', // gemini-2.5-flash (Grounding)
  FLASH_LITE = 'FLASH_LITE',     // gemini-2.5-flash-lite-latest (Fast)
  PRO_VISION = 'PRO_VISION'      // gemini-3-pro-preview (Analysis)
}

export enum ImageModelType {
  FLASH = 'FLASH', // gemini-2.5-flash-image (Standard/No Key Selection needed)
  PRO = 'PRO'      // gemini-3-pro-image-preview (High Res/Requires Key Selection)
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  image?: string; // base64
  groundingUrls?: Array<{uri: string; title: string}>;
  isThinking?: boolean;
}

export interface ImageGenConfig {
  prompt: string;
  aspectRatio: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '9:16' | '16:9' | '21:9';
  imageSize: '1K' | '2K' | '4K';
}

export interface LiveConnectionState {
  isConnected: boolean;
  isSpeaking: boolean;
  error: string | null;
}

// Augment window for AI Studio key selection
declare global {
  // Define AIStudio interface to merge with any existing global definition
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }

  interface Window {
    aistudio?: AIStudio;
    webkitAudioContext: typeof AudioContext;
    Prism?: any;
  }
}