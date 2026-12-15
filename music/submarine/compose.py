"""Why Subs Implode (E15): the score is read from public/submarine/timeline.json (sims/submarine.ts).

The sound is the owner-approved sketch v1 (music/submarine/sketch.py: Bb Phrygian, 128.57 BPM, a short kick_909 on
Bb1, a held Bb1 sub). Every sound has its picture:
- kick (kick_909 on Bb1): the nose lamps flash and the pressure arrows shove in; 3+3+2 while diving, four from the
  bolts, doubled past the crush depth, one hit for the implosion, out until the last bar (3+3+2 into the loop)
- sub (sub_bass Bb1, held a bar): the water pressure; gone in the silence after the implosion
- ping (a high Bb on every bar's 1): the sonar ring growing from the sub
- hat (metal_hat on the off-beats, bolts to the implosion): the red alarm lamp on the sail
- lead (numpy function voices, y = semitones above Bb3, x = beats; the monitor draws the same functions):
  diving (a step down the scale on every beat, the sub drops 15 m each), pressure (a squeeze on every beat that
  springs back), alarm (F / Gb on 8ths), dive (past the crush depth), dent (an octave drop on every beat: a dent)
- counter: the diving line an octave up over the dents
- bolt / leak / bubble: one blip per bolt popping, leak spurt, bubble rising
- implosion: one low Bb with the kick and the white flash
Run from the repo root:  uv run --locked python music/submarine/compose.py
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
from target_sound import render_buses  # noqa: E402

HERE = Path(__file__).resolve().parent
PUBLIC = ROOT / "public" / "submarine"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = tl["rootHz"]  # Bb3
EV = tl["events"]
PH = [0, 1, 3, 5, 7, 8, 10]


def of(instr):
    return [e for e in EV if e["instrument"] == instr]


def deg(d):
    d = np.asarray(d).astype(int)
    return 12 * np.floor_divide(d, 7) + np.asarray(PH)[np.mod(d, 7)]


def glide(table):
    def f(x):
        k = np.floor(x)
        w = np.clip((x - k - 0.85) / 0.15, 0, 1)
        w = w * w * (3 - 2 * w)
        return table(k) + (table(k + 1) - table(k)) * w
    return f


def diving(x0, shift=0):
    def table(k):
        i = np.mod(np.floor_divide(k - x0, 4), 4)
        j = np.mod(k - x0, 4)
        return deg(7 - i - j).astype(float) + shift
    return glide(table)


def pressure(x):
    floor = np.asarray([0, -2, -4, -5], float)[np.clip(((x - 16) // 4).astype(int), 0, 3)]
    return floor + 12 * np.exp(-5 * np.mod(x, 1.0))


FNS = {
    "diving": (lambda x0: diving(x0), dict(env="eighth")),
    "pressure": (lambda x0: pressure, dict(env="beat")),
    "alarm": (lambda x0: (lambda x: np.where(np.mod(np.floor(x * 2), 2) == 0, 7.0, 8.0)), dict(drive=6.0, env="eighth")),
    "dive": (lambda x0: (lambda x: 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))),
             dict(drive=12.0, octave_layer=0.3, gain=0.9)),
    "dent": (lambda x0: (lambda x: 12 - 12 * (1 - np.exp(-8 * np.mod(x, 1.0)))), dict(drive=12.0, env="beat")),
    "diving_high": (lambda x0: diving(x0 - 1, 12), dict(drive=5.0, octave_layer=0.3, env="eighth")),
}
ENVS = {
    "eighth": lambda x: 0.5 + 0.5 * np.exp(-6 * np.mod(x, 0.5)),
    "beat": lambda x: 0.6 + 0.4 * np.exp(-3 * np.mod(x, 1.0)),
    None: None,
}


def voice(y_of_x, x0, x1, drive=9.0, octave_layer=0.5, env=None, gain=1.0):
    n0, n1 = int(round(x0 * SPB * SR)), int(round(x1 * SPB * SR))
    x = np.arange(n0, n1) / SR / SPB
    ph = 2 * np.pi * np.cumsum(ROOT_HZ * 2 ** (y_of_x(x) / 12)) / SR
    s = np.tanh(drive * np.sin(ph)) + octave_layer * np.tanh(3 * np.sin(2 * ph))
    if ENVS[env] is not None:
        s *= ENVS[env](x)
    fade = np.minimum(1, np.minimum(np.arange(len(s)), np.arange(len(s))[::-1]) / (0.004 * SR))
    out = np.zeros(N)
    out[n0:n1] = gain * s * fade
    return out


def blip(at_beat, semis, length, drive=4.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.tanh(drive * np.sin(2 * np.pi * ROOT_HZ * 2 ** (semis / 12) * t)) * np.exp(-t / (length / 3))
    out = np.zeros(N)
    i = int(round(at_beat * SPB * SR))
    out[i:i + n] += s[: N - i]
    return out


def fn_track(instr):
    out = np.zeros(N)
    for e in of(instr):
        make, kw = FNS[e["fn"]]
        kw = dict(kw)
        env = kw.pop("env", None)
        out += voice(make(e["beat"]), e["beat"], e["beat"] + e["durationBeats"], env=env, **kw)
    return out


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
    kick = [Note(pitch=36, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("kick")]
    sub = [Note(pitch=e["tone"], start=e["beat"], duration=e["durationBeats"], velocity=0.9) for e in of("sub")]
    hats = [Note(pitch=80, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("hat")]
    buses = {
        "kick": Track(name="Hull lamps", instrument="kick_909", gain=1.0, notes=tuple(kick),
                      tone=Tone(brightness=0.8, decay_seconds=0.18, tuning_semitones=1.6),  # on Bb1 (measured 58.2 Hz)
                      effects=(Distortion(drive=8.0, mix=1.0), Filter(mode="highpass", cutoff_hz=40, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=3500, resonance=0.1))),
        "sub": Track(name="Pressure", instrument="sub_bass", gain=0.7, tone=Tone(brightness=0.5), notes=tuple(sub),
                     release_seconds=0.05, effects=(Distortion(drive=5.0, mix=0.7), Filter(mode="lowpass", cutoff_hz=160))),
        "hat": Track(name="Alarm lamp", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=tl["seed"], sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    stems["lead"] = mono(fn_track("lead"))
    stems["counter"] = mono(fn_track("counter"))
    stems["ping"] = mono(sum(blip(e["beat"], e["tone"], 0.35, drive=1.5) for e in of("ping")))
    stems["bolt"] = mono(sum(blip(e["beat"], e["tone"], 0.04, drive=6.0) for e in of("bolt")))
    stems["leak"] = mono(sum(blip(e["beat"], e["tone"], 0.08, drive=7.0) for e in of("leak")))
    stems["bubble"] = mono(sum(blip(e["beat"], e["tone"], 0.12, drive=3.0) for e in of("bubble")))
    stems["implosion"] = mono(sum(blip(e["beat"], e["tone"], 1.2, drive=14.0) for e in of("implosion")))
    target = {"kick": 0.0, "sub": -2.0, "lead": 0.0, "counter": -5.0, "bubble": -4.0, "ping": -9.0, "bolt": -9.0,
              "leak": -2.0, "implosion": 0.0, "hat": -14.0}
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
    (HERE / "output").mkdir(exist_ok=True)
    (HERE / "output" / "report.json").write_text(json.dumps(report, indent=2, default=str))
    print(report)
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root Bb (Phrygian), kick_909 on Bb1 (3+3+2 / four / doubled), held Bb1 sub")
    for c in tl["chapters"]:
        print(f"bars {c['from'] // 4 + 1:2d}-{c['to'] // 4:2d}  {c['name']:12s} {c['formula']}")
    print("written", out)


if __name__ == "__main__":
    main()
