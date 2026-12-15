"""v4. Earthquake vs a tower, the tower's sensors as sound: 24-bar audio sketch for the owner's go/no-go (E14).

The recipe the owner approved on Dam Break (docs/reference-the-lab.md): one pedal under the whole song, one function
per 4-bar chapter as the lead (y = semitones above C4, x = beats; the monitor will draw the same function), an
escalation where the gaps halve, then the drop with a pitch dive and at most two functions at once.
This one ends the other way: the tower HOLDS, and the last bars land on the major third (the relief).

Against the last three (Dam Break 150 F Phrygian swoop + held sub; Elevator 128.57 D Aeolian 909 + acid 16ths;
Vending machine clipped-sine family on E/A): 138.46 BPM, C Phrygian, a driven kick_909 with an off-beat
rumble (the ground shaking), two function voices moving against each other (the tower and its damper ball).

  bars 1-4   TREMOR      the needle: C/Db on 16ths (the Phrygian half step), up to G on every beat
  bars 5-8   SWAY        one lean per beat, wider each bar: Eb/C, G/G, Ab/Ab, C5/C3
  bars 9-12  THE DAMPER  the lean shrinks (C5/C3, Ab/Ab, G/G, Eb/C); the ball swings against it, a consonance under it
  bars 13-16 AFTERSHOCKS t(n+1) - t(n) halves every bar: jolts 1/2 beat apart, then 1/4, 1/8, 1/16, straight into
                         the drop (v4: no break; the owner picked "langsung masuk", so it differs from Dam Break)
  bars 17-20 THE BIG ONE a dive C6 -> C2 on the downbeat, then the full lean (C5/C3, Ab/Ab, G/G, C5/C3) + the ball
  bars 21-24 IT HOLDS    the lean shrinks and rests on C4 over G3: an open fifth, no third (v2's major third: "terlalu happy")
Every voice rests on a tone of C minor (C Eb G, Ab at the peaks) for the beat and glides only in its last 15 % (v1 glided all the time and
the voices crossed in clashes: "agak aneh").

Function voices are numpy (owner's choice A for scenario videos); kick, rumble and hats are the library's own.
Run: uv run --locked python music/earthquake/sketch.py [out.wav]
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

BPM = 1800 / 13  # 138.46: 13 frames a beat at 30 fps
SR = 48000
BARS = 24
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = 261.63  # C4
SECTIONS = [(1, 4, "TREMOR"), (5, 8, "SWAY"), (9, 12, "THE DAMPER"), (13, 16, "AFTERSHOCKS"), (17, 20, "THE BIG ONE"), (21, 24, "IT HOLDS")]


def per_bar(values, x0):
    """A stepped amplitude: one value per bar from beat x0 (chord tones only: 1 Db, 4 E, 7 G/F, 12 C)."""
    def f(x):
        i = np.clip(((x - x0) // 4).astype(int), 0, len(values) - 1)
        return np.asarray(values, float)[i]
    return f


# --- the functions (semitones above C4, x in beats) -------------------------------------------------------------
# v2 (owner: "agak aneh"): v1 glided through every semitone and the two voices crossed in clashes. Now every voice
# rests on a chord tone of C (C E G) for the beat and only glides in the last 15 % of it, to the next tone.
def steps(table):
    """table(k) -> the chord tone for beat k; rests on it, glides into the next in the beat's last 0.15."""
    def f(x):
        k = np.floor(x)
        w = np.clip((x - k - 0.85) / 0.15, 0, 1)
        w = w * w * (3 - 2 * w)
        a, b = table(k), table(k + 1)
        return a + (b - a) * w
    return f


def by_bar(pairs, x0):
    """pairs per bar from beat x0: (up, down); even beats up, odd beats down (one lean per beat)."""
    def table(k):
        i = np.clip(((k - x0) // 4).astype(int), 0, len(pairs) - 1)
        p = np.asarray(pairs, float)[i]
        return np.where(np.mod(k, 2) == 0, p[..., 0], p[..., 1])
    return table


def tremor(x):  # the needle: C and Db on 16ths (the Phrygian half step), a twitch every beat up to G
    k = np.floor(x * 4)
    return np.where(np.mod(k, 4) == 0, 7.0, np.where(np.mod(k, 2) == 0, 1.0, 0.0))


def sway(pairs, x0):
    return steps(by_bar(pairs, x0))


def damper(pairs, x0):  # against the tower: low when it is high (C3 / G3 under C, E, G)
    return steps(by_bar(pairs, x0))


def settle(x):
    """IT HOLDS: the swing shrinks bar by bar, then the last bar rests on C4 (no third: it held, but nobody cheers)."""
    return np.where(x < 91.85, sway([(12, 0), (7, -5), (3, 0), (3, 0)], 80)(x), 0.0)


def dive(x, x0=64.0):
    return 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))


def gap_beats(lo=48.0):
    out, x = [], lo
    for step, until in ((0.5, lo + 4), (0.25, lo + 8), (0.125, lo + 12), (0.0625, lo + 16)):
        while x < until - 1e-9:
            out.append(x)
            x += step
    return out


def rattle_beats(lo, hi, seed=14):
    """Windows rattling: Poisson on the 16th grid, rate growing with the sway."""
    rng = np.random.default_rng(seed)
    return [s / 4 for s in range(int(lo * 4), int(hi * 4))
            if rng.random() < 1 - np.exp(-1.5 * 2 ** ((s / 4 - lo) / 4) / 4)]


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


def eighth_env(x):
    return 0.55 + 0.45 * np.exp(-5 * np.mod(x, 0.5))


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
    brk = ()  # v4: no break
    kick = [Note(pitch=36, start=float(b), duration=0.5, velocity=1.0) for b in range(BEATS) if b not in brk]
    kick += [Note(pitch=36, start=b + 0.75, duration=0.25, velocity=0.8) for b in range(64, BEATS, 2)]  # the big one: a pickup
    rumble = [Note(pitch=24, start=b + 0.5, duration=0.45, velocity=0.9) for b in range(BEATS) if b not in brk]
    hats = [Note(pitch=80, start=b + 0.5, duration=0.1, velocity=0.6) for b in range(16, BEATS) if b not in brk]
    buses = {
        "kick": Track(name="Ground", instrument="kick_909", gain=1.0, notes=tuple(sorted(kick, key=lambda n: n.start)),
                      tone=Tone(brightness=0.9, decay_seconds=0.28, tuning_semitones=3.4),  # centred on C2
                      effects=(Distortion(drive=10.0, mix=1.0), Filter(mode="highpass", cutoff_hz=40, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
        "rumble": Track(name="Rumble", instrument="sub_bass", gain=0.7, tone=Tone(brightness=0.5), notes=tuple(rumble),
                        release_seconds=0.04, effects=(Distortion(drive=4.0, mix=0.7), Filter(mode="lowpass", cutoff_hz=140))),
        "hat": Track(name="Warning lamp", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=14, sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    tower = voice(tremor, 0, 16, env=lambda x: 0.5 + 0.5 * np.exp(-12 * np.mod(x, 0.25)))  # TREMOR: the needle
    tower += voice(sway([(3, 0), (7, -5), (8, -4), (12, -12)], 16), 16, 32, env=beat_env)  # SWAY: wider each bar
    tower += voice(sway([(12, -12), (8, -4), (7, -5), (3, 0)], 32), 32, 48, env=beat_env)  # THE DAMPER: shrinking
    tower += 0.9 * voice(dive, 64, 65, drive=12.0, octave_layer=0.3)                        # THE BIG ONE: the dive
    big = [(12, -12), (8, -4), (7, -5), (12, -12)]
    tower += voice(sway(big, 64), 65, 80, drive=12.0, env=beat_env)                        # full swing
    tower += voice(settle, 80, 96, drive=10.0, env=beat_env)                                # IT HOLDS
    # the ball against the tower, always a consonance under it: C3 under C/Eb/G/Ab, Eb3 under Ab3, C4 under G3
    against = {(12, -12): (-12, 0), (8, -4): (-12, -9), (7, -5): (-12, 0), (3, 0): (-12, -5)}
    ball = voice(damper([against[p] for p in [(12, -12), (8, -4), (7, -5), (3, 0)]], 32), 32, 48, drive=5.0, octave_layer=0.3)
    ball += voice(damper([against[p] for p in big], 64), 64, 80, drive=6.0, octave_layer=0.3)
    ball += voice(damper([(-5, 7), (0, 7), (-5, 3)], 80), 80, 92, drive=5.0, octave_layer=0.3)  # the answer, higher
    ball += voice(lambda x: -5 + 0 * x, 92, 96, drive=5.0, octave_layer=0.3)               # G3 under C4: an open fifth
    jolts = sum(blip(b, 12 + (12 if b >= 63 else 0), length=0.09, drive=8.0) for b in gap_beats())
    rattles = sum(blip(b, 19 if i % 3 else 16, length=0.04) for i, b in enumerate(rattle_beats(16, 32)))

    stems["tower"] = mono(tower)
    stems["damper"] = mono(ball)
    stems["jolts"] = mono(jolts)
    stems["rattles"] = mono(rattles)
    target = {"kick": 0.0, "rumble": -2.0, "tower": 0.0, "damper": -4.0, "jolts": -1.0, "rattles": -10.0, "hat": -14.0}
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] = stems[k] * 10 ** ((target[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "music" / "earthquake" / "output" / "sketch.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(out.parent / "sketch-stems" / f"{k}.wav", v * norm)
    print(finish_loop(out, BEATS * SPB))
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root C (Phrygian), kick_909 + off-beat rumble on C1")
    for a, b, name in SECTIONS:
        print(f"bars {a:2d}-{b:2d}  {name}")
    print("written", out)


if __name__ == "__main__":
    main()
