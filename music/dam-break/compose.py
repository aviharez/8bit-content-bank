"""How a Dam Breaks: the score is read from public/dam-break/timeline.json (sims/dam-break.ts).

The sound is the approved sketch v5 (music/dam-break/sketch.py, The Lab recipe, docs/reference-the-lab.md), now driven
by the sim's events so every sound has its picture:
- kick (swoop onto F2): the crest lamps flash; the "and" of odd beats in the breach; out for the silence (bar 16)
- sub (F1, held per bar): the pedal under every bar but the silence
- function voices (numpy, y = semitones above F3, x = beats, owner's choice A): the monitor draws the same function;
  pressure = the dam face throbbing red, water_level = the gauge and the reservoir surging, dive = the wall bursting,
  pressure_loud = the flood surging
- siren (numpy): the town's siren lamps, their brightness follows the pitch
- drip / gap / last-drip / echo: one blip per spurt, per gap spurt, the last drop, each debris splash
- groan: the crack opening in the silence
- hat (metal_hat): the tower strobe on the off-beats
Run from the repo root:  uv run --locked python music/dam-break/compose.py
"""

import json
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

HERE = Path(__file__).resolve().parent
PUBLIC = ROOT / "public" / "dam-break"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = tl["rootHz"]  # F3
EV = tl["events"]
F_PHRYGIAN = np.array([0, 1, 3, 5, 7, 8, 10, 12])


def of(instr):
    return [e for e in EV if e["instrument"] == instr]


# --- the functions (the same formulas as sims/dam-break.ts) ----------------------------------------------------
def pressure(x):
    return 12 * np.exp(-6 * np.mod(x, 0.5)) - 12


def water_level(x):
    raw = 12 * (1 - np.exp(-np.mod(x, 4) / 1.5))
    idx = np.clip(np.searchsorted(F_PHRYGIAN, raw, side="right") - 1, 0, len(F_PHRYGIAN) - 1)
    return F_PHRYGIAN[idx].astype(float)


def siren(x):
    return 9.5 - 2.5 * np.cos(np.pi * x)


def siren_high(x):
    return 15.5 - 3.5 * np.cos(np.pi * x)


def dive(x, x0=64.0):
    return 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))


def groan(x):
    return -12 + 0.5 * (1 - np.cos(np.pi * x / 2))


def pulse_env(x):
    return 0.55 + 0.45 * np.exp(-5 * np.mod(x, 0.5))


def groan_env(x):
    return np.clip((x - 60) * 2, 0, 1) * np.clip((64 - x) * 4, 0, 1)


# fn name -> (function, gain, drive, octave layer, envelope)
VOICES = {
    "pressure": (pressure, 1.0, 9.0, 0.5, pulse_env),
    "water_level": (water_level, 0.8, 10.0, 0.5, None),
    "dive": (dive, 0.9, 12.0, 0.3, None),
    "pressure_loud": (pressure, 1.0, 12.0, 0.5, pulse_env),
    "siren": (siren, 0.6, 4.0, 0.2, None),
    "siren_high": (siren_high, 0.55, 4.0, 0.2, None),
    "groan": (groan, 0.5, 6.0, 0.2, groan_env),
}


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


def from_event(e):
    fn, gain, drive, octave, env = VOICES[e["fn"]]
    return gain * voice(fn, e["beat"], e["beat"] + e["durationBeats"], drive, octave, env)


def blip(at_beat, semis, length=0.06, drive=4.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.tanh(drive * np.sin(2 * np.pi * ROOT_HZ * 2 ** (semis / 12) * t)) * np.exp(-t / (length / 3))
    out = np.zeros(N)
    i = int(at_beat * SPB * SR)
    out[i:i + n] += s
    return out


def blips(instr, gain=1.0, length=0.06, drive=4.0):
    return sum((gain * blip(e["beat"], e["tone"], length, drive) for e in of(instr)), np.zeros(N))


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
    kicks = sorted((e["beat"], e["velocity"], e["durationBeats"]) for e in of("kick"))
    kicks = [(b, v, min(ln, kicks[i + 1][0] - b) if i + 1 < len(kicks) else ln) for i, (b, v, ln) in enumerate(kicks)]
    sub_notes = [Note(pitch=e["tone"], start=e["beat"], duration=e["durationBeats"], velocity=0.9) for e in of("sub")]
    hat_notes = [Note(pitch=80, start=e["beat"], duration=0.1, velocity=e["velocity"]) for e in of("hat")]
    buses = {
        "kick": swoop_track(kicks, pitch=41),  # F2
        "sub": Track(name="sub", instrument="sub_bass", gain=0.6, tone=Tone(brightness=0.4), notes=tuple(sub_notes),
                     release_seconds=0.05, effects=(Distortion(drive=3.0, mix=0.6), Filter(mode="lowpass", cutoff_hz=120))),
        "hat": Track(name="hat", instrument="metal_hat", gain=0.5, notes=tuple(hat_notes)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=67, sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    stems["function"] = mono(sum(from_event(e) for e in of("function")))
    stems["siren"] = mono(sum(from_event(e) for e in of("siren")))
    stems["drips"] = mono(blips("drip") + blips("echo", gain=0.6))
    stems["gaps"] = mono(blips("gap", length=0.09, drive=8.0))
    stems["break"] = mono(sum(from_event(e) for e in of("groan")) + blips("last-drip", length=0.12))

    # levels relative to the kick (sketch v5): kick and sub forward (the pedal), the function voice is the hook
    target = {"kick": 0.0, "sub": -3.0, "function": 0.0, "siren": -5.0, "drips": -9.0, "gaps": -1.0,
              "break": -6.0, "hat": -14.0}
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] = stems[k] * 10 ** ((target[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = PUBLIC / "track.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(HERE / "output" / "stems" / f"{k}.wav", v * norm)
    report = finish_loop(out, BEATS * SPB)
    print(report)
    (HERE / "output").mkdir(parents=True, exist_ok=True)
    (HERE / "output" / "report.json").write_text(json.dumps({k: (float(v) if isinstance(v, np.floating) else v)
                                                            for k, v in report.items()}, indent=2, default=float))
    print(f"{BPM:.0f} BPM, {BEATS * SPB:.1f} s, root F (Phrygian), pedal F1/F2")
    for c in tl["chapters"]:
        print(f"bars {c['from'] // 4 + 1:2d}-{c['to'] // 4:2d}  {c['n']} {c['name']:12s} {c['formula']}")
    print("written", out)


if __name__ == "__main__":
    main()
