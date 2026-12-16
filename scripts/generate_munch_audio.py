#!/usr/bin/env python3
"""Generate pre-rendered WAV assets matching What2Eat Figma feedback.ts synthesis."""

from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

SAMPLE_RATE = 24000
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "audio"


def hz(midi: int) -> float:
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def osc_sample(shape: str, phase: float) -> float:
    p = phase - math.floor(phase)
    if shape == "triangle":
        return 4.0 * abs(p - 0.5) - 1.0
    return math.sin(2.0 * math.pi * p)


def render_voice(
    buf: list[float],
    start_s: float,
    freq: float,
    seconds: float,
    level: float,
    shape: str = "sine",
    end_freq: float | None = None,
    attack: float = 0.009,
    rate: int = SAMPLE_RATE,
) -> None:
    if end_freq is None:
        end_freq = freq
    start_idx = max(0, int(round(start_s * rate)))
    stop_s = start_s + seconds + 0.008
    stop_idx = min(len(buf), int(math.ceil(stop_s * rate)))
    if start_idx >= stop_idx:
        return

    phase = 0.0
    inv_rate = 1.0 / rate
    freq_ratio = max(1e-6, end_freq / max(1e-6, freq))
    decay_dur = max(1e-4, seconds - attack)
    attack_dur = max(1e-4, attack)

    for idx in range(start_idx, stop_idx):
        t = idx * inv_rate - start_s
        if t < 0.0:
            continue
        if t <= seconds:
            progress = t / max(1e-6, seconds)
            inst_freq = freq * (freq_ratio ** progress)
        else:
            inst_freq = end_freq

        if t < attack_dur:
            env = 0.0001 * ((level / 0.0001) ** (t / attack_dur))
        elif t <= seconds:
            env = level * ((0.0001 / level) ** ((t - attack_dur) / decay_dur))
        else:
            env = 0.0001

        buf[idx] += osc_sample(shape, phase) * env
        phase += inst_freq * inv_rate


def apply_lowpass_biquad(samples: list[float], cutoff_hz: float = 2050.0, q: float = 0.7071, rate: int = SAMPLE_RATE) -> list[float]:
    w0 = 2.0 * math.pi * cutoff_hz / rate
    cos_w0 = math.cos(w0)
    sin_w0 = math.sin(w0)
    alpha = sin_w0 / (2.0 * q)

    b0 = (1.0 - cos_w0) / 2.0
    b1 = 1.0 - cos_w0
    b2 = (1.0 - cos_w0) / 2.0
    a0 = 1.0 + alpha
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha

    nb0, nb1, nb2 = b0 / a0, b1 / a0, b2 / a0
    na1, na2 = a1 / a0, a2 / a0

    x1 = x2 = y1 = y2 = 0.0
    out = [0.0] * len(samples)
    for i, x0 in enumerate(samples):
        y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2
        x2, x1 = x1, x0
        y2, y1 = y1, y0
        out[i] = y0
    return out


def write_wav(path: Path, samples: list[float], rate: int = SAMPLE_RATE) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = max((abs(s) for s in samples), default=1.0)
    scale = 32767.0 if peak <= 1.0 else (32767.0 * 0.98 / peak)
    pcm = bytearray()
    for s in samples:
        clamped = max(-32767, min(32767, int(round(s * scale))))
        pcm.extend(struct.pack("<h", clamped))

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(bytes(pcm))


def generate_lofi_loop(rate: int = 12000) -> list[float]:
    beat = 0.625
    length = int(round(rate * beat * 32))
    buf = [0.0] * (length * 2)

    chords = [
        [48, 55, 59, 64],
        [45, 55, 59, 60],
        [50, 57, 60, 65],
        [43, 53, 57, 62],
        [52, 55, 59, 67],
        [45, 55, 60, 64],
        [41, 53, 57, 64],
        [43, 55, 60, 62],
    ]
    melody = [
        [76, 79, 74, 72],
        [71, 72, 76, 79],
        [77, 76, 72, 74],
        [71, 74, 76, 74],
        [79, 83, 81, 79],
        [76, 72, 71, 72],
        [69, 72, 76, 77],
        [74, 72, 67, 71],
    ]

    for bar in range(16):
        start = bar * beat * 4.0
        chord = chords[bar % 8]
        render_voice(buf, start, hz(chord[0]), 1.53, 0.13, "sine", hz(chord[0]), 0.04, rate=rate)
        render_voice(buf, start + beat * 2.1, hz(chord[0] + 12), 0.87, 0.057, "sine", hz(chord[0] + 12), 0.038, rate=rate)

        for index, note in enumerate(chord[1:]):
            render_voice(buf, start + 0.07 * index + 0.04, hz(note), 2.8, 0.049, "triangle", hz(note), 0.065, rate=rate)
            render_voice(buf, start + 0.07 * index + 0.048, hz(note + 12), 1.5, 0.016, "sine", hz(note + 12), 0.035, rate=rate)

        for index, note in enumerate(melody[bar % 8]):
            at = start + [0.5, 1.25, 2.53, 3.3][index] * beat
            dur = 0.62 + 0.1 * (index % 2)
            render_voice(buf, at, hz(note), dur, 0.056, "triangle", hz(note), 0.014, rate=rate)
            render_voice(buf, at, hz(note) * 2.01, 0.18, 0.014, "sine", hz(note) * 2.01, 0.009, rate=rate)
            render_voice(buf, at + beat * 0.78, hz(note), 0.5, 0.012, "sine", hz(note), 0.03, rate=rate)

        for t in (0.0, 2.53):
            render_voice(buf, start + t * beat, 108.0, 0.26, 0.055, "sine", 48.0, 0.009, rate=rate)
        for t in (1.04, 3.04):
            render_voice(buf, start + t * beat, 216.0, 0.12, 0.023, "triangle", 136.0, 0.009, rate=rate)

    filtered = apply_lowpass_biquad(buf, cutoff_hz=2050.0, q=0.7071, rate=rate)
    return filtered[length : length * 2]


def generate_cues() -> dict[str, list[float]]:
    cues: dict[str, list[float]] = {}

    def make_buf(duration_s: float) -> list[float]:
        return [0.0] * int(math.ceil(duration_s * SAMPLE_RATE))

    pop = make_buf(0.14)
    render_voice(pop, 0.0, 690, 0.095, 0.19, "sine", 395)
    render_voice(pop, 0.009, 1100, 0.06, 0.03, "sine", 720)
    cues["cue-pop"] = pop

    confirm = make_buf(0.42)
    render_voice(confirm, 0.0, 660, 0.23, 0.16, "triangle", 660)
    render_voice(confirm, 0.09, 880, 0.28, 0.13, "sine", 880)
    cues["cue-confirm"] = confirm

    move = make_buf(0.24)
    render_voice(move, 0.0, 390, 0.18, 0.105, "sine", 820)
    render_voice(move, 0.02, 630, 0.17, 0.03, "sine", 1200)
    cues["cue-move"] = move

    success = make_buf(0.62)
    for i, f in enumerate((698, 880, 1047)):
        render_voice(success, i * 0.093, f, 0.38, 0.12, "sine", f)
        render_voice(success, i * 0.093, f * 2.01, 0.18, 0.039, "sine", f * 2.01)
    cues["cue-success"] = success

    reward = make_buf(0.68)
    for i, f in enumerate((784, 988, 1175, 1568)):
        render_voice(reward, i * 0.065, f, 0.42, 0.09, "sine", f)
        render_voice(reward, i * 0.065 + 0.02, f * 1.5, 0.23, 0.023, "sine", f * 1.5)
    cues["cue-reward"] = reward

    random_cue = make_buf(0.46)
    for i, f in enumerate((410, 530, 470, 710)):
        at = (0.0, 0.07, 0.16, 0.28)[i]
        render_voice(random_cue, at, f, 0.14, 0.12, "triangle", f * 1.45)
    cues["cue-random"] = random_cue

    error_cue = make_buf(0.28)
    render_voice(error_cue, 0.0, 253, 0.14, 0.13, "sine", 169)
    render_voice(error_cue, 0.085, 219, 0.16, 0.10, "sine", 151)
    cues["cue-error"] = error_cue

    return cues


def main() -> None:
    loop_samples = generate_lofi_loop(rate=12000)
    write_wav(OUT_DIR / "munch-lofi-loop.wav", loop_samples, rate=12000)
    for name, samples in generate_cues().items():
        write_wav(OUT_DIR / f"{name}.wav", samples)
    print(f"[OK] Generated 8 WAV assets in {OUT_DIR}")


if __name__ == "__main__":
    main()
