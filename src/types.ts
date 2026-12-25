export type FireworkShape =
  | 'random'
  | 'circle'
  | 'willow'
  | 'heart'
  | 'star'
  | 'spiral'
  | 'text';

export interface WishItem {
  id: string;
  author: string;
  message: string;
  createdAt: number;
  accent: 'gold' | 'rose' | 'cyan' | 'violet';
  isUser?: boolean;
}

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isNewYear: boolean;
}

export interface FireworkSoundCallbacks {
  onLaunch?: (intensity: number) => void;
  onExplode?: (intensity: number, isFinale: boolean) => void;
  onShake?: (amount: number) => void;
}

export type CardThemeId =
  | 'imperial-gold'
  | 'crimson-lantern'
  | 'aurora-violet'
  | 'sapphire-star';

export interface GreetingCardData {
  id: string;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  message: string;
  theme: CardThemeId;
  createdAt: number;
}

