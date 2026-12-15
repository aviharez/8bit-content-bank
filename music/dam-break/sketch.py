"""Dam break, its last seconds as math: 24-bar audio sketch in the @thel.ab67 style, for the owner's go/no-go.

Built on the study in docs/reference-the-lab.md (7 reels, 2026-12-15):
- one pedal under the whole song: the kick (swoop onto F2) and a clipped F1 sub, from the first bar to the last,
  except the one-bar break. The functions ride on top as the lead.
- one function per 4-bar chapter; y = semitones above F3, x = beats (the monitor will draw the same function).
- the ending is their recipe, not every function at once (v2 stacked them: "jelek banget"): escalate until the gaps
  vanish, a break, then the drop with a big pitch dive and at most two functions: the opening throb returns with
  the siren.

  bars 1-4   PRESSURE    p(x) = 12 e^(-6 mod(x, 1/2)) - 12         a throb, an octave swoop every 8th
  bars 5-8   SEEPAGE     lambda(x) = 2 * 2^(x/4) drips per beat     Poisson drips doubling every bar, over the throb
  bars 9-12  WATER LEVEL h(x) = scale step of 12(1 - e^(-mod(x,4)/1.5))   the level climbs in steps every bar
  bars 13-15 THE GAPS    t(n+1) - t(n) halves every bar            drips 1/2 beat apart, then 1/4, then 1/8 and 1/16
  bar  16    (break)     the pedal stops; the dam groans (F2 <-> Gb2), one last drip
  bars 17-20 BREACH      a dive F5 -> F1 on the downbeat, then the throb from bar 1 returns + the siren 7 + 5 sin(pi x)
  bars 21-24 BREACH'     the same, the siren an octave higher (12 + 7 ... turning on F and C); drips echo on F

The function voices are synthesised with numpy (owner's choice A, 2026-12-15); the kick, the sub and the hats are
the library's own instruments; finish_loop masters it.

Run: uv run --locked python music/dam-break/sketch.py [out.wav]
"""

import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "music" / "_shared"))

from audio_as_code import Distortion, Filter, Note, Tone, Track  # noqa: E402
from mastering import finish_loop  # noqa: E402
from swoop import swoop_track  # noqa: E402
from target_sound import render_buses  # noqa: E402

BPM = 150.0  # 12 frames a beat at 30 fps
SR = 48000
BARS = 24
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = 174.61  # F3
F_PHRYGIAN = np.array([0, 1, 3, 5, 7, 8, 10, 12])  # F Gb Ab Bb C Db Eb F
BREAK_BAR = 15  # 0-based: bar 16
SECTIONS = [(1, 4, "PRESSURE"), (5, 8, "SEEPAGE"), (9, 12, "WATER LEVEL"), (13, 15, "THE GAPS"),
            (16, 16, "(break)"), (17, 20, "BREACH"), (21, 24, "BREACH'")]


# --- the functions (semitones above F3, x in beats); the scene will draw these same functions ------------------
def pressure(x):
    return 12 * np.exp(-6 * np.mod(x, 0.5)) - 12


def water_level(x):
    raw = 12 * (1 - np.exp(-np.mod(x, 4) / 1.5))
    idx = np.clip(np.searchsorted(F_PHRYGIAN, raw, side="right") - 1, 0, len(F_PHRYGIAN) - 1)
    return F_PHRYGIAN[idx].astype(float)


def siren(x):  # turns on C4 and F4: both ends on the pedal's chord
    return 9.5 - 2.5 * np.cos(np.pi * x)


def siren_high(x):  # the answer: turns on F4 and C5
    return 15.5 - 3.5 * np.cos(np.pi * x)


def dive(x, x0=64.0):
    """The breach: F5 falls to F1 in one beat (exponential), then holds low under the first throb."""
    return 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))


def groan(x):
    """The dam groans in the break: F2 and Gb2, swapped slowly (the half step is the tension)."""
    return -12 + 0.5 * (1 - np.cos(np.pi * x / 2))


def drip_beats(lo, hi, seed=67):
    """Poisson drips with rate 2 * 2^(x/4) per beat, snapped to the 16th grid (one grid, no competing pattern)."""
    rng = np.random.default_rng(seed)
    out = []
    for step in range(int(lo * 4), int(hi * 4)):
        x = step / 4
        if rng.random() < 1 - np.exp(-2 * 2 ** ((x - lo) / 4) / 4):
            out.append(x)
    return out


def gap_beats(lo=48.0):
    """THE GAPS: the time between drips halves every bar: 1/2, 1/4, 1/8, and 1/16 in the last beat."""
    out, x = [], lo
    for step, until in ((0.5, lo + 4), (0.25, lo + 8), (0.125, lo + 11), (0.0625, lo + 12)):
        while x < until - 1e-9:
            out.append(x)
            x += step
    return out


# --- numpy voices ---------------------------------------------------------------------------------------------
def voice(y_of_x, x0, x1, drive=9.0, octave_layer=0.5, env=None, root=ROOT_HZ):
    n0, n1 = int(x0 * SPB * SR), int(x1 * SPB * SR)
    x = np.arange(n0, n1) / SR / SPB
    ph = 2 * np.pi * np.cumsum(root * 2 ** (y_of_x(x) / 12)) / SR
    s = np.tanh(drive * np.sin(ph)) + octave_layer * np.tanh(3 * np.sin(2 * ph))
    if env is not None:
        s *= env(x)
    fade = np.minimum(1, np.minimum(np.arange(len(s)), np.arange(len(s))[::-1]) / (0.004 * SR))
    out = np.zeros(N)
    out[n0:n1] = s * fade
    return out


def blip(at_beat, semis, length=0.06, drive=4.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.tanh(drive * np.sin(2 * np.pi * ROOT_HZ * 2 ** (semis / 12) * t)) * np.exp(-t / (length / 3))
    out = np.zeros(N)
    i = int(at_beat * SPB * SR)
    out[i:i + n] += s
    return out


def pulse_env(x):  # each 8th re-strikes, then sags: the throb
    return 0.55 + 0.45 * np.exp(-5 * np.mod(x, 0.5))


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def rms_db(x):
    """Level while the part plays (parts that only play in some sections are not read as quieter)."""
    w = int(0.05 * SR)
    e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, len(x) - w, w)])
    on = e[e > e.max() * 1e-3]
    return 10 * np.log10(np.mean(on) + 1e-12)


def mono(x):
    return np.stack([x, x], 1)


def main():
    brk = range(BREAK_BAR * 4, BREAK_BAR * 4 + 4)
    # the pedal: kick on every beat (+ the "and" of every other beat in BREACH), F1 sub; both stop for the break
    kick_hits = []
    for b in range(BEATS):
        if b in brk:
            continue
        kick_hits.append((b, 1.0, 1.0))
        if b >= 64 and b % 2 == 1:
            kick_hits.append((b + 0.5, 0.85, 0.5))
    kick_hits.sort()
    kick_hits = [(b, v, min(ln, kick_hits[i + 1][0] - b) if i + 1 < len(kick_hits) else ln)
                 for i, (b, v, ln) in enumerate(kick_hits)]
    sub_notes = [Note(pitch=29, start=float(bar * 4), duration=4.0, velocity=0.9) for bar in range(BARS) if bar != BREAK_BAR]
    hat_notes = [Note(pitch=80, start=b + 0.5, duration=0.1, velocity=0.6) for b in range(16, BEATS) if b not in brk]
    buses = {
        "kick": swoop_track(kick_hits, pitch=41),  # F2
        "sub": Track(name="sub", instrument="sub_bass", gain=0.6, tone=Tone(brightness=0.4), notes=tuple(sub_notes),
                     release_seconds=0.05, effects=(Distortion(drive=3.0, mix=0.6), Filter(mode="lowpass", cutoff_hz=120))),
        "hat": Track(name="hat", instrument="metal_hat", gain=0.5, notes=tuple(hat_notes)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=67, sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    # the lead: one function per chapter
    fn = voice(pressure, 0, 32, env=pulse_env)                                   # PRESSURE (and under SEEPAGE)
    fn += 0.8 * voice(water_level, 32, 48, drive=10.0)                            # WATER LEVEL
    fn += 0.9 * voice(dive, 64, 65, drive=12.0, octave_layer=0.3)                 # the breach: the dive
    fn += voice(pressure, 65, 96, drive=12.0, env=pulse_env)                      # the opening throb returns
    sir = 0.6 * voice(siren, 64, 80, drive=4.0, octave_layer=0.2)                 # + the siren
    sir += 0.55 * voice(siren_high, 80, 96, drive=4.0, octave_layer=0.2)          # answer: an octave up
    groan_v = 0.5 * voice(groan, 60, 64, drive=6.0, octave_layer=0.2,
                          env=lambda x: np.clip((x - 60) * 2, 0, 1) * np.clip((64 - x) * 4, 0, 1))
    drips = sum(blip(b, 24 if i % 3 else 19) for i, b in enumerate(drip_beats(16, 32)))
    gaps = sum(blip(b, 12 + (12 if b >= 59 else 0), length=0.09, drive=8.0) for b in gap_beats())  # F4; the last beat jumps to F5
    last_drip = blip(62.0, 24, length=0.12)
    echo = sum(0.6 * blip(b, 24 if i % 2 else 36) for i, b in enumerate(drip_beats(80, 96, seed=7)))  # on F only

    stems["function"] = mono(fn)
    stems["siren"] = mono(sir)
    stems["drips"] = mono(drips + echo)
    stems["gaps"] = mono(gaps)
    stems["break"] = mono(groan_v + last_drip)

    # levels relative to the kick: kick and sub forward (the pedal), the function voice is the hook
    target = {"kick": 0.0, "sub": -3.0, "function": 0.0, "siren": -5.0, "drips": -9.0, "gaps": -1.0,
              "break": -6.0, "hat": -14.0}
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] = stems[k] * 10 ** ((target[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "music" / "dam-break" / "output" / "sketch.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(out.parent / "sketch-stems" / f"{k}.wav", v * norm)
    print(finish_loop(out, BEATS * SPB))
    print(f"{BPM:.0f} BPM, {BEATS * SPB:.1f} s, root F (Phrygian), pedal F1/F2")
    for a, b, name in SECTIONS:
        print(f"bars {a:2d}-{b:2d}  {name}")
    print("written", out)


if __name__ == "__main__":
    main()
