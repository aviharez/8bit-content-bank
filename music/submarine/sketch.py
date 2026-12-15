"""v1. A submarine sinks past its crush depth, its sensors as sound: 24-bar audio sketch for the owner's go/no-go (E15).

The Dam Break recipe the owner asked for again ("audionya kaya bendungan", docs/reference-the-lab.md):
- one pedal under the song;
- one function per 4-bar chapter as the lead (y = semitones above Bb3, x = beats; the monitor will draw it);
- an escalation where the gaps halve;
- the drop with a pitch dive and at most two functions at once.

Against the last three:
| video | tempo | key | kick |
|---|---|---|---|
| Will It Fall | 138.46 | C Phrygian | four-on-the-floor kick_909 + off-beat rumble |
| Dam Break | 150 | F Phrygian | swoop kick + held F1 sub |
| Elevator | 128.57 | D Aeolian | 909 + acid 16ths |
| here | 128.57 (slower, heavier) | Bb Phrygian | short 909 on Bb1 in 3+3+2, then four, then doubled |

Here the bass is a held, driven Bb1 sub (the pressure) and the sonar ping is on every bar's 1.

  bars 1-4   DIVING      the depth line: down the scale one step a beat, each bar starting a step lower
  bars 5-8   PRESSURE    the hull creaks: a jump an octave up on every beat that sags back to the depth floor
  bars 9-12  BOLTS       the alarm: F/Gb on 8ths (a half step); bolts pop on the 16th grid, more each bar
  bars 13-16 THE LEAKS   leaks spray with the gaps halving (1/2, 1/4, 1/8, 1/16 beat), each bar higher; alarm on
  bars 17-20 CRUSH DEPTH a dive Bb5 -> Bb1 on the downbeat; the hull dents on every beat (an octave drop) under
                         the diving line an octave up
  bars 21-24 IMPLOSION   the hull implodes (beat 80); silence but the sonar; bubbles rise up the scale on 8ths
                         (the diving line reversed) to Bb4, back into bar 1
Function voices are numpy (owner's choice A for scenario videos); kick, sub and hats are the library's own.
Run: uv run --locked python music/submarine/sketch.py [out.wav]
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

BPM = 1800 / 14  # 128.57: 14 frames a beat at 30 fps
SR = 48000
BARS = 24
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = 233.08  # Bb3
PH = [0, 1, 3, 5, 7, 8, 10]  # Phrygian


def deg(d):
    d = np.asarray(d).astype(int)
    return 12 * np.floor_divide(d, 7) + np.asarray(PH)[np.mod(d, 7)]


def glide(table):
    """table(k) -> the tone for beat k; rests on it, glides into the next only in the beat's last 15 %."""
    def f(x):
        k = np.floor(x)
        w = np.clip((x - k - 0.85) / 0.15, 0, 1)
        w = w * w * (3 - 2 * w)
        return table(k) + (table(k + 1) - table(k)) * w
    return f


def diving(x0, shift=0):
    """Bar i from x0: beats step down the scale from degree 7 - i (Bb4, Ab, Gb, F; then Ab, Gb, F, Eb; ...)."""
    def table(k):
        i = np.mod(np.floor_divide(k - x0, 4), 4)
        j = np.mod(k - x0, 4)
        return deg(7 - i - j).astype(float) + shift
    return glide(table)


def pressure(x):
    """A creak on every beat: up an octave, sagging back to this bar's depth floor (Bb, Ab, Gb, F)."""
    floor = np.asarray([0, -2, -4, -5], float)[np.clip(((x - 16) // 4).astype(int), 0, 3)]
    return floor + 12 * np.exp(-5 * np.mod(x, 1.0))


def alarm(x):  # F / Gb on 8ths: the alarm lamp
    return np.where(np.mod(np.floor(x * 2), 2) == 0, 7.0, 8.0)


def dive(x, x0=64.0):
    return 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))


def dent(x):  # the hull dents on every beat: from Bb4 an octave down, fast
    return 12 - 12 * (1 - np.exp(-8 * np.mod(x, 1.0)))


def gap_beats(lo=48.0):
    out, x = [], lo
    for step, until in ((0.5, lo + 4), (0.25, lo + 8), (0.125, lo + 12), (0.0625, lo + 16)):
        while x < until - 1e-9:
            out.append(x)
            x += step
    return out


def poisson_16ths(lo, hi, seed=15):
    rng = np.random.default_rng(seed)
    return [s / 4 for s in range(int(lo * 4), int(hi * 4)) if rng.random() < 1 - np.exp(-1.2 * 2 ** ((s / 4 - lo) / 4) / 4)]


# --- numpy voices ---------------------------------------------------------------------------------------------
def voice(y_of_x, x0, x1, drive=9.0, octave_layer=0.5, env=None):
    n0, n1 = int(x0 * SPB * SR), int(x1 * SPB * SR)
    x = np.arange(n0, n1) / SR / SPB
    ph = 2 * np.pi * np.cumsum(ROOT_HZ * 2 ** (y_of_x(x) / 12)) / SR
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
    out[i:i + n] += s[: N - i]
    return out


def eighth_env(x):
    return 0.5 + 0.5 * np.exp(-6 * np.mod(x, 0.5))


def beat_env(x):
    return 0.6 + 0.4 * np.exp(-3 * np.mod(x, 1.0))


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


def main():
    kick_beats = []
    for bar in range(BARS):
        b0 = bar * 4
        if bar < 8 or bar == 23:
            kick_beats += [b0, b0 + 1.5, b0 + 3]          # 3+3+2: the sub diving
        elif bar < 16:
            kick_beats += [b0 + k for k in range(4)]      # four: the bolts, the leaks
        elif bar < 20:
            kick_beats += [b0 + k * 0.5 for k in range(8)]  # crush depth: doubled
    kick_beats.append(80.0)  # the implosion
    kick = [Note(pitch=36, start=float(b), duration=0.4, velocity=1.0) for b in kick_beats]
    sub = [Note(pitch=34, start=float(b * 4), duration=4.0, velocity=0.9) for b in range(BARS) if not 20 <= b < 23]
    hats = [Note(pitch=80, start=b + 0.5, duration=0.1, velocity=0.6) for b in range(32, 80)]
    buses = {
        "kick": Track(name="Hull", instrument="kick_909", gain=1.0, notes=tuple(kick),
                      tone=Tone(brightness=0.8, decay_seconds=0.18, tuning_semitones=1.6),  # short, on Bb1 (measured)
                      effects=(Distortion(drive=8.0, mix=1.0), Filter(mode="highpass", cutoff_hz=40, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=3500, resonance=0.1))),
        "sub": Track(name="Pressure", instrument="sub_bass", gain=0.7, tone=Tone(brightness=0.5), notes=tuple(sub),
                     release_seconds=0.05, effects=(Distortion(drive=5.0, mix=0.7), Filter(mode="lowpass", cutoff_hz=160))),
        "hat": Track(name="Alarm lamp", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=15, sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    lead = voice(diving(0), 0, 16, env=eighth_env)                                   # DIVING
    lead += voice(pressure, 16, 32, env=beat_env)                                     # PRESSURE
    lead += voice(alarm, 32, 64, drive=6.0, env=eighth_env)                           # BOLTS + THE LEAKS
    lead += 0.9 * voice(dive, 64, 65, drive=12.0, octave_layer=0.3)                   # CRUSH DEPTH: the dive
    lead += voice(dent, 65, 80, drive=12.0, env=beat_env)                             # the hull dents
    counter = voice(diving(64, 12), 65, 80, drive=5.0, octave_layer=0.3, env=eighth_env)  # the diving line, up an octave
    bubbles = sum(blip(80.5 + 0.5 * i, float(deg(i + 1)), length=0.12, drive=3.0) for i in range(23))  # Cb up to Bb4
    ping = sum(blip(b * 4, 24, length=0.35, drive=1.5) for b in range(BARS))        # the sonar, every bar's 1
    bolts = sum(blip(b, 19 if i % 2 else 24, length=0.04, drive=6.0) for i, b in enumerate(poisson_16ths(32, 48)))
    leaks = sum(blip(b, [12, 15, 17, 19][min(3, int((b - 48) // 4))], length=0.08, drive=7.0) for b in gap_beats())
    implosion = blip(80, -24, length=1.2, drive=14.0)

    stems.update(lead=mono(lead), counter=mono(counter), bubbles=mono(bubbles), ping=mono(ping), bolts=mono(bolts),
                 leaks=mono(leaks), implosion=mono(implosion))
    target = {"kick": 0.0, "sub": -2.0, "lead": 0.0, "counter": -5.0, "bubbles": -4.0, "ping": -9.0, "bolts": -9.0,
              "leaks": -2.0, "implosion": 0.0, "hat": -14.0}
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] = stems[k] * 10 ** ((target[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "music" / "submarine" / "output" / "sketch.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(out.parent / "sketch-stems" / f"{k}.wav", v * norm)
    print(finish_loop(out, BEATS * SPB))
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root Bb (Phrygian), kick_909 on Bb1 in 3+3+2 / four / doubled, held Bb1 sub")
    print("written", out)


if __name__ == "__main__":
    main()
