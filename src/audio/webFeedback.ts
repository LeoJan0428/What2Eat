import {
  type AudioPreferences,
  type Cue,
  DEFAULT_AUDIO_PREFERENCES,
  type FeedbackController,
  HAPTIC_PATTERNS,
} from './feedbackTypes';

function voice(
  context: BaseAudioContext,
  out: AudioNode,
  start: number,
  frequency: number,
  seconds: number,
  level: number,
  shape: OscillatorType = 'sine',
  end = frequency,
  attack = 0.009,
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(end, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(out);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.008);
}

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

// Original eight-bar instrumental. Render two passes, then keep the second
// so notes that ring over the loop point retain their tails at the seam.
async function createLoop(): Promise<AudioBuffer> {
  const rate = 24000;
  const beat = 0.625;
  const length = rate * beat * 32;
  const context = new OfflineAudioContext(1, length * 2, rate);
  const mellow = context.createBiquadFilter();
  mellow.type = 'lowpass';
  mellow.frequency.value = 2050;
  mellow.connect(context.destination);

  const chords = [
    [48, 55, 59, 64],
    [45, 55, 59, 60],
    [50, 57, 60, 65],
    [43, 53, 57, 62],
    [52, 55, 59, 67],
    [45, 55, 60, 64],
    [41, 53, 57, 64],
    [43, 55, 60, 62],
  ];
  const melody = [
    [76, 79, 74, 72],
    [71, 72, 76, 79],
    [77, 76, 72, 74],
    [71, 74, 76, 74],
    [79, 83, 81, 79],
    [76, 72, 71, 72],
    [69, 72, 76, 77],
    [74, 72, 67, 71],
  ];

  for (let bar = 0; bar < 16; bar++) {
    const start = bar * beat * 4;
    const chord = chords[bar % 8];
    voice(context, mellow, start, hz(chord[0]), 1.53, 0.13, 'sine', hz(chord[0]), 0.04);
    voice(
      context,
      mellow,
      start + beat * 2.1,
      hz(chord[0] + 12),
      0.87,
      0.057,
      'sine',
      hz(chord[0] + 12),
      0.038,
    );
    chord.slice(1).forEach((note, index) => {
      voice(context, mellow, start + 0.07 * index + 0.04, hz(note), 2.8, 0.049, 'triangle', hz(note), 0.065);
      voice(
        context,
        mellow,
        start + 0.07 * index + 0.048,
        hz(note + 12),
        1.5,
        0.016,
        'sine',
        hz(note + 12),
        0.035,
      );
    });
    melody[bar % 8].forEach((note, index) => {
      const at = start + [0.5, 1.25, 2.53, 3.3][index] * beat;
      voice(context, mellow, at, hz(note), 0.62 + 0.1 * (index % 2), 0.056, 'triangle', hz(note), 0.014);
      voice(context, mellow, at, hz(note) * 2.01, 0.18, 0.014);
      voice(context, mellow, at + beat * 0.78, hz(note), 0.5, 0.012, 'sine', hz(note), 0.03);
    });
    [0, 2.53].forEach((t) => voice(context, mellow, start + t * beat, 108, 0.26, 0.055, 'sine', 48));
    [1.04, 3.04].forEach((t) => voice(context, mellow, start + t * beat, 216, 0.12, 0.023, 'triangle', 136));
  }

  const rendered = await context.startRendering();
  const buffer = context.createBuffer(1, length, rate);
  buffer.copyToChannel(rendered.getChannelData(0).subarray(length), 0);
  return buffer;
}

type AudioContextCtor = typeof AudioContext;

export class WebFeedbackEngine implements FeedbackController {
  settings: AudioPreferences = DEFAULT_AUDIO_PREFERENCES;
  private context?: AudioContext;
  private musicGain?: GainNode;
  private effectsGain?: GainNode;
  private loop?: Promise<AudioBuffer>;
  private player?: AudioBufferSourceNode;
  private vibrationAt = -Infinity;
  private cueAt = -Infinity;
  private stopped = false;

  get canVibrate(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  get canPlay(): boolean {
    return Boolean(this.audioClass());
  }

  private audioClass(): AudioContextCtor | undefined {
    if (typeof window === 'undefined') {
      return undefined;
    }
    const win = window as Window & {
      AudioContext?: AudioContextCtor;
      webkitAudioContext?: AudioContextCtor;
    };
    return win.AudioContext || win.webkitAudioContext;
  }

  configure(next: AudioPreferences): void {
    this.settings = next;
    this.syncGain();
    if (!next.haptics && this.canVibrate) {
      navigator.vibrate(0);
    }
    if (next.music && this.context?.state === 'running') {
      this.startMusic();
    }
  }

  activate(): void {
    const Audio = this.audioClass();
    if (!Audio || (!this.settings.music && !this.settings.effects)) {
      return;
    }
    try {
      if (!this.context) {
        this.stopped = false;
        this.context = new Audio();
        this.musicGain = this.context.createGain();
        this.effectsGain = this.context.createGain();
        this.musicGain.gain.value = 0;
        this.effectsGain.gain.value = this.settings.effectsVolume / 100;
        this.musicGain.connect(this.context.destination);
        this.effectsGain.connect(this.context.destination);
        this.syncGain();
      }
      if (this.context.state === 'running') {
        this.startMusic();
      } else {
        void this.context
          .resume()
          .then(() => this.startMusic())
          .catch(() => {});
      }
    } catch {
      /* Audio is optional in embedded and restricted browsers. */
    }
  }

  private syncGain(): void {
    if (!this.context || !this.musicGain || !this.effectsGain) {
      return;
    }
    const now = this.context.currentTime;
    this.musicGain.gain.setTargetAtTime(
      this.settings.music ? this.settings.musicVolume / 100 : 0,
      now,
      0.04,
    );
    this.effectsGain.gain.setTargetAtTime(
      this.settings.effects ? this.settings.effectsVolume / 100 : 0,
      now,
      0.02,
    );
  }

  private startMusic(): void {
    const context = this.context;
    if (!context || this.player || !this.settings.music || this.stopped) {
      return;
    }
    this.loop ??= createLoop();
    void this.loop
      .then((buffer) => {
        if (
          this.player ||
          context !== this.context ||
          !this.settings.music ||
          this.stopped ||
          !this.musicGain
        ) {
          return;
        }
        const player = context.createBufferSource();
        player.buffer = buffer;
        player.loop = true;
        player.connect(this.musicGain);
        player.start();
        this.player = player;
      })
      .catch(() => {});
  }

  play(cue: Cue): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const isHidden = typeof document !== 'undefined' && document.hidden;
    if (
      this.settings.haptics &&
      this.canVibrate &&
      !isHidden &&
      now - this.vibrationAt > 85
    ) {
      this.vibrationAt = now;
      navigator.vibrate(HAPTIC_PATTERNS[cue]);
    }
    if (!this.settings.effects || !this.settings.effectsVolume || now - this.cueAt < 38) {
      return;
    }
    this.cueAt = now;
    const context = this.context;
    if (!context || !this.effectsGain || context.state === 'closed') {
      return;
    }
    const target = this.effectsGain;
    const t = context.currentTime + 0.006;
    const tone = (
      f: number,
      offset: number,
      duration: number,
      level: number,
      end = f,
      shape: OscillatorType = 'sine',
    ): void => voice(context, target, t + offset, f, duration, level, shape, end);

    switch (cue) {
      case 'pop':
        tone(690, 0, 0.095, 0.19, 395);
        tone(1100, 0.009, 0.06, 0.03, 720);
        break;
      case 'confirm':
        tone(660, 0, 0.23, 0.16, 660, 'triangle');
        tone(880, 0.09, 0.28, 0.13);
        break;
      case 'move':
        tone(390, 0, 0.18, 0.105, 820);
        tone(630, 0.02, 0.17, 0.03, 1200);
        break;
      case 'success':
        [698, 880, 1047].forEach((f, i) => {
          tone(f, i * 0.093, 0.38, 0.12);
          tone(f * 2.01, i * 0.093, 0.18, 0.039);
        });
        break;
      case 'reward':
        [784, 988, 1175, 1568].forEach((f, i) => {
          tone(f, i * 0.065, 0.42, 0.09);
          tone(f * 1.5, i * 0.065 + 0.02, 0.23, 0.023);
        });
        break;
      case 'random':
        [410, 530, 470, 710].forEach((f, i) =>
          tone(f, [0, 0.07, 0.16, 0.28][i], 0.14, 0.12, f * 1.45, 'triangle'),
        );
        break;
      case 'error':
        tone(253, 0, 0.14, 0.13, 169);
        tone(219, 0.085, 0.16, 0.1, 151);
        break;
    }
  }

  dispose(): void {
    this.stopped = true;
    this.player?.stop();
    this.player = undefined;
    void this.context?.close().catch(() => {});
    this.context = undefined;
  }
}
