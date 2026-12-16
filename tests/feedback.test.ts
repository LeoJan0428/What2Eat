jest.mock('@react-native-async-storage/async-storage', () => {
  const memory: Record<string, string> = {};
  return {
    setItem: jest.fn(async (key: string, value: string) => {
      memory[key] = value;
    }),
    getItem: jest.fn(async (key: string) => memory[key] ?? null),
    removeItem: jest.fn(async (key: string) => {
      delete memory[key];
    }),
    clear: jest.fn(async () => {
      for (const k of Object.keys(memory)) {
        delete memory[k];
      }
    }),
  };
});

import {
  clampVolume,
  DEFAULT_AUDIO_PREFERENCES,
  normalizeAudioPreferences,
  WebFeedbackEngine,
} from '../src/audio';
import { buildInitialUserPrefs, useUserPrefsStore } from '../src/store';

describe('MUNCH Audio & Feedback Engine Tests', () => {
  beforeEach(() => {
    useUserPrefsStore.setState(buildInitialUserPrefs());
  });

  it('預設偏好對齊 Figma 139:692（預設靜音、音樂 25%、音效 65%、震動開）', () => {
    expect(DEFAULT_AUDIO_PREFERENCES).toEqual({
      music: false,
      effects: true,
      haptics: true,
      musicVolume: 25,
      effectsVolume: 65,
    });
  });

  it('clampVolume 與 normalizeAudioPreferences 正確限制邊界值', () => {
    expect(clampVolume(-20)).toBe(0);
    expect(clampVolume(150)).toBe(100);
    expect(clampVolume(37.6)).toBe(38);
    expect(clampVolume(Number.NaN)).toBe(0);

    expect(
      normalizeAudioPreferences({
        music: true,
        musicVolume: 120,
        effectsVolume: -5,
      }),
    ).toEqual({
      music: true,
      effects: true,
      haptics: true,
      musicVolume: 100,
      effectsVolume: 0,
    });
  });

  it('useUserPrefsStore updateAudioPreferences 可更新並鎖定音量邊界', () => {
    const store = useUserPrefsStore.getState();
    store.updateAudioPreferences({ music: true, musicVolume: 45 });
    expect(useUserPrefsStore.getState().audioPreferences).toEqual({
      music: true,
      effects: true,
      haptics: true,
      musicVolume: 45,
      effectsVolume: 65,
    });

    store.updateAudioPreferences({ musicVolume: 999, effectsVolume: -10 });
    expect(useUserPrefsStore.getState().audioPreferences.musicVolume).toBe(100);
    expect(useUserPrefsStore.getState().audioPreferences.effectsVolume).toBe(0);
  });

  it('WebFeedbackEngine 在無 AudioContext 的環境下安全降級且不拋錯', () => {
    const engine = new WebFeedbackEngine();
    expect(engine.canPlay).toBe(false);
    expect(() => {
      engine.configure({
        ...DEFAULT_AUDIO_PREFERENCES,
        music: true,
      });
      engine.activate();
      engine.play('pop');
      engine.play('confirm');
      engine.dispose();
    }).not.toThrow();
  });

  it('WebFeedbackEngine 在有 AudioContext 時完成 activate / play / dispose 生命週期', () => {
    const oscMock = {
      type: 'sine',
      frequency: {
        setValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn(),
      },
      connect: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
    };
    const createGainMock = () => ({
      gain: {
        value: 0,
        setValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn(),
        setTargetAtTime: jest.fn(),
      },
      connect: jest.fn((dest: unknown) => dest),
    });

    class MockAudioContext {
      state: AudioContextState = 'running';
      currentTime = 0;
      destination = {};
      createGain = jest.fn(createGainMock);
      createOscillator = jest.fn(() => {
        oscMock.connect.mockImplementation((dest: unknown) => dest);
        return oscMock;
      });
      resume = jest.fn(async () => {});
      close = jest.fn(async () => {});
    }

    const globalObj = globalThis as { window?: { AudioContext?: unknown } };
    const prevWindow = globalObj.window;
    globalObj.window = { AudioContext: MockAudioContext };

    try {
      const engine = new WebFeedbackEngine();
      expect(engine.canPlay).toBe(true);
      engine.configure({
        ...DEFAULT_AUDIO_PREFERENCES,
        music: false,
        effects: true,
        effectsVolume: 80,
      });
      engine.activate();
      engine.play('reward');
      expect(oscMock.start).toHaveBeenCalled();
      engine.dispose();
    } finally {
      globalObj.window = prevWindow;
    }
  });
});
