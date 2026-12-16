import {
  type AudioPlayer,
  type AudioSource,
  createAudioPlayer,
  setAudioModeAsync,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import {
  type AudioPreferences,
  type Cue,
  DEFAULT_AUDIO_PREFERENCES,
  type FeedbackController,
  HAPTIC_PATTERNS,
} from './feedbackTypes';

const MUSIC_LOOP_SOURCE: AudioSource = require('../../assets/audio/munch-lofi-loop.wav');

const CUE_SOURCES: Record<Cue, AudioSource> = {
  pop: require('../../assets/audio/cue-pop.wav'),
  confirm: require('../../assets/audio/cue-confirm.wav'),
  move: require('../../assets/audio/cue-move.wav'),
  success: require('../../assets/audio/cue-success.wav'),
  reward: require('../../assets/audio/cue-reward.wav'),
  random: require('../../assets/audio/cue-random.wav'),
  error: require('../../assets/audio/cue-error.wav'),
};

export class NativeFeedbackEngine implements FeedbackController {
  settings: AudioPreferences = DEFAULT_AUDIO_PREFERENCES;
  private musicPlayer?: AudioPlayer;
  private cuePlayers: Partial<Record<Cue, AudioPlayer>> = {};
  private audioModeConfigured = false;
  private activated = false;
  private stopped = false;
  private vibrationAt = -Infinity;
  private cueAt = -Infinity;

  get canPlay(): boolean {
    return Platform.OS === 'ios' || Platform.OS === 'android';
  }

  get canVibrate(): boolean {
    return Platform.OS === 'ios' || Platform.OS === 'android';
  }

  configure(next: AudioPreferences): void {
    this.settings = next;
    this.syncMusicState();
    this.syncEffectsVolume();
  }

  activate(): void {
    if (this.stopped) {
      return;
    }
    this.activated = true;
    if (!this.audioModeConfigured) {
      this.audioModeConfigured = true;
      void setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      }).catch(() => {});
    }
    this.syncMusicState();
  }

  private ensureMusicPlayer(): AudioPlayer | undefined {
    if (this.stopped) {
      return undefined;
    }
    if (!this.musicPlayer) {
      try {
        const player = createAudioPlayer(MUSIC_LOOP_SOURCE);
        player.loop = true;
        player.volume = this.settings.music ? this.settings.musicVolume / 100 : 0;
        this.musicPlayer = player;
      } catch {
        return undefined;
      }
    }
    return this.musicPlayer;
  }

  private syncMusicState(): void {
    if (this.stopped) {
      return;
    }
    if (!this.settings.music) {
      if (this.musicPlayer) {
        try {
          this.musicPlayer.volume = 0;
          this.musicPlayer.pause();
        } catch {
          /* ignore */
        }
      }
      return;
    }
    if (!this.activated) {
      return;
    }
    const player = this.ensureMusicPlayer();
    if (!player) {
      return;
    }
    try {
      player.loop = true;
      player.volume = this.settings.musicVolume / 100;
      if (!player.playing) {
        player.play();
      }
    } catch {
      /* ignore */
    }
  }

  private syncEffectsVolume(): void {
    const vol = this.settings.effects ? this.settings.effectsVolume / 100 : 0;
    for (const player of Object.values(this.cuePlayers)) {
      if (!player) {
        continue;
      }
      try {
        player.volume = vol;
      } catch {
        /* ignore */
      }
    }
  }

  private triggerHaptic(cue: Cue): void {
    try {
      switch (cue) {
        case 'move':
          void Haptics.selectionAsync().catch(() => {});
          break;
        case 'pop':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {},
          );
          break;
        case 'confirm':
        case 'random':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {},
          );
          break;
        case 'success':
        case 'reward':
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          ).catch(() => {});
          break;
        case 'error':
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning,
          ).catch(() => {});
          break;
      }
    } catch {
      const pattern = HAPTIC_PATTERNS[cue];
      if (typeof pattern === 'number') {
        Vibration.vibrate(pattern);
      } else {
        Vibration.vibrate(pattern);
      }
    }
  }

  play(cue: Cue): void {
    if (this.stopped) {
      return;
    }
    const now = Date.now();
    if (this.settings.haptics && now - this.vibrationAt > 85) {
      this.vibrationAt = now;
      this.triggerHaptic(cue);
    }

    if (
      !this.settings.effects ||
      !this.settings.effectsVolume ||
      now - this.cueAt < 38
    ) {
      return;
    }
    this.cueAt = now;

    try {
      let player = this.cuePlayers[cue];
      if (!player) {
        player = createAudioPlayer(CUE_SOURCES[cue]);
        this.cuePlayers[cue] = player;
      }
      player.volume = this.settings.effectsVolume / 100;
      void player
        .seekTo(0)
        .then(() => {
          player?.play();
        })
        .catch(() => {
          try {
            player?.play();
          } catch {
            /* ignore */
          }
        });
    } catch {
      /* Audio playback is optional in restricted environments. */
    }
  }

  dispose(): void {
    this.stopped = true;
    try {
      this.musicPlayer?.pause();
      this.musicPlayer?.release();
    } catch {
      /* ignore */
    }
    this.musicPlayer = undefined;

    for (const player of Object.values(this.cuePlayers)) {
      try {
        player?.pause();
        player?.release();
      } catch {
        /* ignore */
      }
    }
    this.cuePlayers = {};
  }
}
