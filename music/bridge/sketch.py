"""v1. A suspension bridge tearing itself apart in the wind, its sensors as sound: 24-bar audio sketch (E16).

One function per 4-bar chapter as the lead (y = semitones above D4, x = beats; the monitor will draw it), an acid
bass whose filter opens with the wind, a short punchy kick_909 on D2 kept on all through.

Against the last three:
| video | tempo | key | kick | bass |
|---|---|---|---|---|
| Why Subs Implode | 128.57 | Bb Phrygian | short 909, 3+3+2 | held Bb1 sub |
| Will It Fall | 138.46 | C Phrygian | 909 four + off-beat rumble | rumble |
| Dam Break | 150 | F Phrygian | swoop kick | held F1 sub |
| here | 150 | D Phrygian dominant | short 909 four, doubled in the collapse | acid 16ths, filter = wind speed |

  bars 1-4   THE WIND     the deck bobs once a beat: D F# A F# (the triad), a step higher each bar
  bars 5-8   THE SWING    the deck swings on 8ths, wider every bar: A(n+1) = A(n) + 1
  bars 9-12  THE TWIST    the edges twist opposite ways on 8ths: up/down, wider every bar; hats = tower lamps
  bars 13-16 CABLES SNAP  a held tremolo root climbing a bar at a time; snaps with gaps halving; snare roll in 15-16
  bars 17-20 COLLAPSE     a dive, then a piece of deck falls on every beat (a falling pitch, lower each bar);
                          kick doubled, the swing line an octave up
  bars 21-23 THE RIVER    the splash (impact), then ripples: a falling triad each beat, fading
  bar 24                  the wind again into bar 1
Run: uv run --locked python music/bridge/sketch.py [out.wav]
"""

import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "music" / "_shared"))

from audio_as_code import Distortion, Filter, Note, Tone, Track  # noqa: E402
from mastering import finish_loop  # noqa: E402
from target_sound import render_buses  # noqa: E402

BPM = 150.0  # 12 frames a beat at 30 fps
SR = 48000
BARS = 24
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = 293.66  # D4
PD = [0, 1, 4, 5, 7, 8, 10]  # Phrygian dominant: D Eb F# G A Bb C


def deg(d):
    d = np.asarray(d).astype(int)
    return 12 * np.floor_divide(d, 7) + np.asarray(PD)[np.mod(d, 7)]


def glide(table, step=1.0):
    def f(x):
        u = x / step
        k = np.floor(u)
        w = np.clip((u - k - 0.85) / 0.15, 0, 1)
        w = w * w * (3 - 2 * w)
        return table(k) + (table(k + 1) - table(k)) * w
    return f


def wind(x0):
    """Beat j of bar i: degree i + (0, 2, 4, 2)[j]: the deck bobbing through the triad, a step higher each bar."""
    def table(k):
        i = np.mod(np.floor_divide(k - x0, 4), 4)
        return deg(i + np.asarray([0, 2, 4, 2])[np.mod(k - x0, 4).astype(int)]).astype(float)
    return glide(table)


def swing(x):
    """8th k: degree round(4 + A sin(pi k / 2)), A = 1, 2, 3, 4 by bar (from beat 16)."""
    def table(k):
        a = np.asarray([1, 2, 3, 4], float)[np.clip(((k / 2 - 16) // 4).astype(int), 0, 3)]
        return deg(np.round(4 + a * np.sin(np.pi * k / 2))).astype(float)
    return glide(table, 0.5)(x)


def twist(x):
    """8th k: the two edges, 7 + a and 7 - a degrees in turn, a = 1, 2, 3, 4 by bar (from beat 32)."""
    def table(k):
        a = np.asarray([1, 2, 3, 4], float)[np.clip(((k / 2 - 32) // 4).astype(int), 0, 3)]
        return deg(7 + np.where(np.mod(k, 2) == 0, a, -a)).astype(float)
    return glide(table, 0.5)(x)


def strain(x):
    """Held, climbing a chord tone each bar: D, F#, A, D (from beat 48)."""
    return np.asarray([0, 4, 7, 12], float)[np.clip(((x - 48) // 4).astype(int), 0, 3)]


def dive(x, x0=64.0):
    return 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))


def fall(x):
    """A piece of deck falls on every beat: h = h0 - 4.9 t^2, from a chord tone that is lower each bar."""
    h0 = np.asarray([12, 7, 4, 0], float)[np.clip(((x - 64) // 4).astype(int), 0, 3)]
    t = np.mod(x, 1.0)
    return h0 - 14 * t * t


def ripple(x):
    """Each beat a falling triad on 8ths+: A F# D (degrees 4, 2, 0), the rings spreading."""
    def table(k):  # k counts 8ths
        return deg(np.asarray([4, 2])[np.mod(k, 2).astype(int)] - 2 * np.mod(np.floor_divide(k, 2), 2)).astype(float)
    return glide(table, 0.5)(x)


def snap_beats(lo=48.0):
    out, x = [], lo
    for step, until in ((1.0, lo + 4), (0.5, lo + 8), (0.25, lo + 12), (0.125, lo + 16)):
        while x < until - 1e-9:
            out.append(x)
            x += step
    return out


def voice(y_of_x, x0, x1, drive=9.0, octave_layer=0.5, env=None):
    n0, n1 = int(round(x0 * SPB * SR)), int(round(x1 * SPB * SR))
    x = np.arange(n0, n1) / SR / SPB
    ph = 2 * np.pi * np.cumsum(ROOT_HZ * 2 ** (y_of_x(x) / 12)) / SR
    s = np.tanh(drive * np.sin(ph)) + octave_layer * np.tanh(3 * np.sin(2 * ph))
    if env is not None:
        s *= env(x)
    fade = np.minimum(1, np.minimum(np.arange(len(s)), np.arange(len(s))[::-1]) / (0.004 * SR))
    out = np.zeros(N)
    out[n0:n1] = s * fade
    return out


def blip(at_beat, semis, length=0.06, drive=4.0, gain=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = gain * np.tanh(drive * np.sin(2 * np.pi * ROOT_HZ * 2 ** (semis / 12) * t)) * np.exp(-t / (length / 3))
    out = np.zeros(N)
    i = int(round(at_beat * SPB * SR))
    out[i:i + n] += s[: N - i]
    return out


def env_8th(x):
    return 0.5 + 0.5 * np.exp(-6 * np.mod(x, 0.5))


def env_16th(x):
    return 0.45 + 0.55 * np.exp(-10 * np.mod(x, 0.25))


def env_beat(x):
    return 0.55 + 0.45 * np.exp(-3 * np.mod(x, 1.0))


def env_ripple(x):
    return env_8th(x) * np.exp(-0.25 * np.clip(x - 81, 0, None))


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def rms_db(x):
    w = int(0.05 * SR)
    e = np.array([np.mean(x[i:i + w] ** 2) for i in range(0, len(x) - w, w)])
    on = e[e > e.max() * 1e-3]
    return 10 * np.log10(np.mean(on) + 1e-12)


def mono(x):
    return np.stack([x, x], 1)


# the wind speed by bar (0..1): it opens the acid filter
WIND = [0.05, 0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7, 0.8, 0.85, 0.9, 0.95,
        1.0, 1.0, 1.0, 1.0, 0.2, 0.1, 0.05, 0.05]


def main():
    kick_beats = []
    for bar in range(BARS):
        b0 = bar * 4
        if bar == 20:
            kick_beats += [b0]  # the splash; the river bar is near-empty
            continue
        kick_beats += [b0 + k for k in range(4)]
        if 16 <= bar < 20:
            kick_beats += [b0 + k + 0.5 for k in range(4)]  # the collapse: doubled
    kick = [Note(pitch=36, start=float(b), duration=0.25, velocity=1.0) for b in kick_beats]

    # acid bass: the cables humming in the wind. 16ths on e/&/a (the kick has the 1), octave on the &,
    # an Eb pickup (the b2) on the last 16th of every 4 bars; out in bar 21, quiet in 22-23
    bass_by_bar = {}
    for bar in range(BARS):
        if bar == 20:
            continue
        for k in range(4):
            for s, p in ((1, 38), (2, 50), (3, 38)):
                b = bar * 4 + k + s / 4
                if 16 <= bar < 20 and s == 2:
                    continue  # the doubled kick takes the &
                pitch = 39 if (b % 16) == 15.75 else p
                bass_by_bar.setdefault(bar, []).append(Note(pitch=pitch, start=b, duration=0.2,
                                                            velocity=1.0 if s == 2 else 0.8))
    acid = dict(brightness=0.82, resonance=0.6, filter_env_octaves=2.2, filter_decay_seconds=0.12)
    snaps = snap_beats()
    snare = [Note(pitch=38, start=56 + s / 4, duration=0.1, velocity=0.35 + 0.6 * s / 32) for s in range(32)
             if s >= 16 or s % 2 == 0]
    hats = [Note(pitch=80, start=b + 0.5, duration=0.1, velocity=0.6) for b in range(32, 80)]
    buses = {
        "kick": Track(name="Deck", instrument="kick_909", gain=1.0, notes=tuple(kick),
                      tone=Tone(brightness=0.9, decay_seconds=0.16, tuning_semitones=2.9),  # centred on D2 (73.4 Hz), measured
                      effects=(Distortion(drive=10.0, mix=1.0), Filter(mode="highpass", cutoff_hz=45, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=4500, resonance=0.1))),
        **{f"bass {bar}": Track(name=f"Cables {bar}", instrument="acid_bass", gain=1.0, notes=tuple(ns),
                                release_seconds=0.02, tone=Tone(cutoff_hz=250 + 1800 * WIND[bar], **acid),
                                effects=(Distortion(drive=3.5, mix=1.0), Filter(mode="highpass", cutoff_hz=45, resonance=0.1)))
           for bar, ns in sorted(bass_by_bar.items())},
        "snare": Track(name="Shudder", instrument="electronic_snare", gain=0.8, notes=tuple(snare)),
        "hat": Track(name="Tower lamps", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=24, sample_rate=SR)
    raw = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}
    stems = {k: v for k, v in raw.items() if not k.startswith("bass")}
    stems["bass"] = sum(v for k, v in raw.items() if k.startswith("bass"))

    lead = voice(wind(0), 0, 16, env=env_beat)                                   # THE WIND
    lead += voice(swing, 16, 32, env=env_8th)                                    # THE SWING
    lead += voice(twist, 32, 48, drive=7.0, env=env_8th)                         # THE TWIST
    lead += voice(strain, 48, 64, drive=6.0, env=env_16th)                       # CABLES SNAP
    lead += 0.9 * voice(dive, 64, 65, drive=12.0, octave_layer=0.3)              # COLLAPSE: the deck breaks
    lead += voice(fall, 65, 80, drive=10.0, env=env_beat)                        # a piece falls every beat
    lead += voice(ripple, 81, 92, drive=5.0, env=env_ripple)                     # THE RIVER
    lead += voice(wind(92), 92, 96, env=env_beat)                                # bar 24: the wind again
    counter = voice(lambda x: swing(x - 48) + 12, 68, 80, drive=5.0, octave_layer=0.3, env=env_8th)
    snap = sum(blip(b, [12, 16, 19, 24][min(3, int((b - 48) // 4))], length=0.05, drive=7.0) for b in snaps)
    splash = blip(80, -24, length=1.0, drive=14.0)

    stems.update(lead=mono(lead), counter=mono(counter), snap=mono(snap), splash=mono(splash))
    target = {"kick": 0.0, "bass": -5.0, "snare": -10.0, "hat": -11.0, "lead": -4.0, "counter": -9.0,
              "snap": -7.0, "splash": 0.0}
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] = stems[k] * 10 ** ((target[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "music" / "bridge" / "output" / "sketch.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(out.parent / "sketch-stems" / f"{k}.wav", v * norm)
    print(finish_loop(out, BEATS * SPB))
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root D (Phrygian dominant), short kick_909 on D2, acid 16ths")
    print("written", out)


if __name__ == "__main__":
    main()
