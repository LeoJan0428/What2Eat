export type Cue =
  | 'pop'
  | 'confirm'
  | 'move'
  | 'success'
  | 'reward'
  | 'random'
  | 'error';

export interface AudioPreferences {
  music: boolean;
  effects: boolean;
  haptics: boolean;
  musicVolume: number;
  effectsVolume: number;
}

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  music: false,
  effects: true,
  haptics: true,
  musicVolume: 25,
  effectsVolume: 65,
};

export const HAPTIC_PATTERNS: Record<Cue, number | number[]> = {
  pop: 9,
  confirm: [15, 31, 9],
  move: 6,
  success: [10, 35, 12, 40, 16],
  reward: [10, 42, 12, 48, 19],
  random: [8, 46, 9, 58, 10, 69, 13],
  error: 10,
};

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function normalizeAudioPreferences(
  partial?: Partial<AudioPreferences>,
): AudioPreferences {
  return {
    music: partial?.music ?? DEFAULT_AUDIO_PREFERENCES.music,
    effects: partial?.effects ?? DEFAULT_AUDIO_PREFERENCES.effects,
    haptics: partial?.haptics ?? DEFAULT_AUDIO_PREFERENCES.haptics,
    musicVolume: clampVolume(
      partial?.musicVolume ?? DEFAULT_AUDIO_PREFERENCES.musicVolume,
    ),
    effectsVolume: clampVolume(
      partial?.effectsVolume ?? DEFAULT_AUDIO_PREFERENCES.effectsVolume,
    ),
  };
}

export interface FeedbackController {
  settings: AudioPreferences;
  readonly canPlay: boolean;
  readonly canVibrate: boolean;
  configure: (next: AudioPreferences) => void;
  activate: () => void;
  play: (cue: Cue) => void;
  dispose: () => void;
}
