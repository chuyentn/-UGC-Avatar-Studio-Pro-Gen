export enum Region {
  Americas = 'Châu Mỹ (Americas)',
  Europe = 'Châu Âu (Europe)',
  Africa = 'Châu Phi (Africa)',
  Asia = 'Châu Á (Asia)',
}

export enum Resolution {
  Res1K = '1K',
  Res2K = '2K',
  Res4K = '4K',
}

export enum AspectRatio {
  Portrait = '9:16',
  Square = '1:1',
  Landscape = '16:9',
}

export enum ContentFormula {
  PAS = 'PAS (Problem – Agitate – Solve)',
  AIDA = 'AIDA (Attention – Interest – Desire – Action)',
  HookStoryOffer = 'The Hook – The Story – The Offer',
  ThreeReasons = '3 Reasons Why / Top List',
}

export enum VideoDuration {
  OneMin = '1 Phút',
  TwoMin = '2 Phút',
}

export interface UserSettings {
  region: Region;
  resolution: Resolution;
  aspectRatio: AspectRatio;
  lighting: string;
  background: string;
  customPrompt: string;
  numberOfImages: number;
  imageProvider?: 'gemini' | 'openai';
  openAIApiKey?: string;
}

export interface GeneratedImage {
  id: string;
  url: string;
  timestamp: number;
  isSelected?: boolean;
}

export interface StoryboardBoard {
  id: string;
  imageUrl: string;
  script: string;
  musicDescription?: string;
  videoUrl?: string;
  isGenerating?: boolean;
  isImprovingImage?: boolean;
  duration: number; // seconds, 5-8
  veoPrompt?: string; // The full prompt used for Veo
}

export interface EnhancedVoice {
  id: string;
  description: string;
}

export type AppTab = 'avatar' | 'script' | 'storyboard';

// Extend Window interface for AI Studio global
declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
