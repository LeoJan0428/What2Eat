import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import {
  type AudioPreferences,
  createFeedbackController,
  type Cue,
  DEFAULT_AUDIO_PREFERENCES,
  type FeedbackController,
  normalizeAudioPreferences,
} from '../audio';
import { useUserPrefsStore } from '../store';

export interface FeedbackContextValue {
  preferences: AudioPreferences;
  canPlay: boolean;
  canVibrate: boolean;
  updatePreferences: (patch: Partial<AudioPreferences>) => void;
  toggleMusic: () => void;
  toggleEffects: () => void;
  toggleHaptics: () => void;
  activate: () => void;
  play: (cue: Cue) => void;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const rawPrefs = useUserPrefsStore((s) => s.audioPreferences);
  const updateAudioPreferences = useUserPrefsStore(
    (s) => s.updateAudioPreferences,
  );
  const preferences = useMemo(
    () => normalizeAudioPreferences(rawPrefs),
    [rawPrefs],
  );

  const controllerRef = useRef<FeedbackController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = createFeedbackController();
  }

  useEffect(() => {
    controllerRef.current?.configure(preferences);
  }, [preferences]);

  useEffect(() => {
    const controller = controllerRef.current;
    return () => {
      controller?.dispose();
    };
  }, []);

  const activate = useCallback(() => {
    controllerRef.current?.activate();
  }, []);

  const play = useCallback((cue: Cue) => {
    controllerRef.current?.play(cue);
  }, []);

  const updatePreferences = useCallback(
    (patch: Partial<AudioPreferences>) => {
      const next = normalizeAudioPreferences({ ...preferences, ...patch });
      controllerRef.current?.configure(next);
      if (next.music || next.effects) {
        controllerRef.current?.activate();
      }
      updateAudioPreferences(patch);
    },
    [preferences, updateAudioPreferences],
  );

  const toggleMusic = useCallback(() => {
    const nextMusic = !preferences.music;
    const next = normalizeAudioPreferences({ ...preferences, music: nextMusic });
    controllerRef.current?.configure(next);
    if (nextMusic || next.effects) {
      controllerRef.current?.activate();
    }
    updateAudioPreferences({ music: nextMusic });
  }, [preferences, updateAudioPreferences]);

  const toggleEffects = useCallback(() => {
    const nextEffects = !preferences.effects;
    const next = normalizeAudioPreferences({
      ...preferences,
      effects: nextEffects,
    });
    controllerRef.current?.configure(next);
    if (nextEffects) {
      controllerRef.current?.activate();
    }
    updateAudioPreferences({ effects: nextEffects });
  }, [preferences, updateAudioPreferences]);

  const toggleHaptics = useCallback(() => {
    updatePreferences({ haptics: !preferences.haptics });
  }, [preferences.haptics, updatePreferences]);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      preferences,
      canPlay: controllerRef.current?.canPlay ?? false,
      canVibrate: controllerRef.current?.canVibrate ?? false,
      updatePreferences,
      toggleMusic,
      toggleEffects,
      toggleHaptics,
      activate,
      play,
    }),
    [
      preferences,
      updatePreferences,
      toggleMusic,
      toggleEffects,
      toggleHaptics,
      activate,
      play,
    ],
  );

  return (
    <FeedbackContext.Provider value={value}>
      {children}
    </FeedbackContext.Provider>
  );
}

const NOOP_FEEDBACK: FeedbackContextValue = {
  preferences: DEFAULT_AUDIO_PREFERENCES,
  canPlay: false,
  canVibrate: false,
  updatePreferences: () => {},
  toggleMusic: () => {},
  toggleEffects: () => {},
  toggleHaptics: () => {},
  activate: () => {},
  play: () => {},
};

export function useFeedback(): FeedbackContextValue {
  const ctx = useContext(FeedbackContext);
  return ctx ?? NOOP_FEEDBACK;
}
