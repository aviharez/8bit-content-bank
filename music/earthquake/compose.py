"""Will It Fall? (E14): the score is read from public/earthquake/timeline.json (sims/earthquake.ts).

The sound is the owner-approved sketch v4 (music/earthquake/sketch.py: C Phrygian, 138.46 BPM, kick_909 on C2, no
break), with the ending rewritten for the real collapse the owner chose ("Roboh beneran"): every sound has its picture.
- kick (kick_909 on C2): the ground thump, the view jolts down; a pickup before every odd beat in the big one; out
  while the tower comes down (beats 82-92), back for the last bar to lead into the first
- rumble (sub_bass C1, off-beats): the mug and pencil hop on the desk; same gaps as the kick
- hat (metal_hat, off-beats from bar 5): the red warning lamp on the mast, until the top half falls with it
- function voices (numpy, y = semitones above C4, x = beats, owner's choice A); the recorder's pens draw the same
  functions and the tower / ball move with them:
  tower: tremor (the needle), sway, shrink, dive (the big one hits), big (full swing), fall (the top half drops,
  h = h0 - g t^2 / 2, C5 down to C2), tremor_end (the ground still hums, into the loop)
  damper: the ball swinging against the tower, a consonance under it; ball_drop (cables snap, it falls)
- jolt: one blip per aftershock (the gap halves each bar); rattle: one blip per rattling window
- snap: the cables snap (a high C); crash: the top half hits the city (a low C, with the kick)
- floor: one blip per floor that gives way, a scale step lower each, 8ths then 16ths then 32nds
Run from the repo root:  uv run --locked python music/earthquake/compose.py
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
PUBLIC = ROOT / "public" / "earthquake"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = tl["rootHz"]  # C4
EV = tl["events"]


def of(instr):
    return [e for e in EV if e["instrument"] == instr]


# --- the functions (the same formulas as sims/earthquake.ts) ---------------------------------------------------
def steps(pairs, x0):
    """One (even beat, odd beat) pair per bar; rests on the tone, glides only in the last 15% of the beat."""
    def f(x):
        k = np.floor(x)
        bar = np.clip(((k - x0) // 4).astype(int), 0, len(pairs) - 1)
        nb = np.clip(((k + 1 - x0) // 4).astype(int), 0, len(pairs) - 1)
        cur = np.array([pairs[b][int(j) % 2] for b, j in zip(bar, k)], dtype=float)
        nxt = np.array([pairs[b][int(j + 1) % 2] for b, j in zip(nb, k)], dtype=float)
        u = np.clip((x - k - 0.85) / 0.15, 0, 1)
        return cur + (nxt - cur) * u * u * (3 - 2 * u)
    return f


def tremor(x):  # the needle: C and Db on 16ths (the Phrygian half step), a twitch every beat up to G
    k = np.floor(x * 4)
    return np.where(np.mod(k, 4) == 0, 7.0, np.where(np.mod(k, 2) == 0, 1.0, 0.0))


SWAY = [(3, 0), (7, -5), (8, -4), (12, -12)]
SHRINK = SWAY[::-1]
BIG = [(12, -12), (8, -4), (7, -5), (12, -12)]
AGAINST = {(12, -12): (-12, 0), (8, -4): (-12, -9), (7, -5): (-12, 0), (3, 0): (-12, -5)}

FNS = {
    "tremor": (lambda x0: tremor, dict(env="sixteenth")),
    "tremor_end": (lambda x0: tremor, dict(env="sixteenth")),
    "sway": (lambda x0: steps(SWAY, x0), dict(env="beat")),
    "shrink": (lambda x0: steps(SHRINK, x0), dict(env="beat")),
    "dive": (lambda x0: (lambda x: 24 - 48 * (1 - np.exp(-5 * np.clip(x - x0, 0, None)))),
             dict(drive=12.0, octave_layer=0.3, gain=0.9)),
    "big": (lambda x0: steps(BIG, x0 - 1), dict(drive=12.0, env="beat")),
    "fall": (lambda x0: (lambda x: 12 - 36 * ((x - x0) / 2) ** 2), dict(drive=12.0, octave_layer=0.3)),
    "against_shrink": (lambda x0: steps([AGAINST[p] for p in SHRINK], x0), dict(drive=5.0, octave_layer=0.3)),
    "against_big": (lambda x0: steps([AGAINST[p] for p in BIG], x0), dict(drive=6.0, octave_layer=0.3)),
    "ball_drop": (lambda x0: (lambda x: -12 - 36 * (1 - np.exp(-4 * (x - x0)))),
                  dict(drive=6.0, octave_layer=0.3, env="drop")),
}
ENVS = {
    "sixteenth": lambda x: 0.5 + 0.5 * np.exp(-12 * np.mod(x, 0.25)),
    "beat": lambda x: 0.6 + 0.4 * np.exp(-3 * np.mod(x, 1.0)),
    "drop": lambda x: np.exp(-2.5 * (x - np.floor(x))),
    None: None,
}


# --- numpy voices ---------------------------------------------------------------------------------------------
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


def blip(at_beat, semis, length, drive=4.0, gain=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.tanh(drive * np.sin(2 * np.pi * ROOT_HZ * 2 ** (semis / 12) * t)) * np.exp(-t / (length / 3))
    out = np.zeros(N)
    i = int(round(at_beat * SPB * SR))
    out[i:i + n] += gain * s[: N - i]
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
    kick += [Note(pitch=36, start=e["beat"], duration=0.5, velocity=1.0) for e in of("crash")]  # the top half lands
    rumble = [Note(pitch=e["tone"], start=e["beat"], duration=e["durationBeats"], velocity=0.9) for e in of("rumble")]
    hats = [Note(pitch=80, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("hat")]
    buses = {
        "kick": Track(name="Ground", instrument="kick_909", gain=1.0, notes=tuple(sorted(kick, key=lambda n: n.start)),
                      tone=Tone(brightness=0.9, decay_seconds=0.28, tuning_semitones=3.4),  # centred on C2
                      effects=(Distortion(drive=10.0, mix=1.0), Filter(mode="highpass", cutoff_hz=40, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
        "rumble": Track(name="Rumble", instrument="sub_bass", gain=0.7, tone=Tone(brightness=0.5), notes=tuple(rumble),
                        release_seconds=0.04, effects=(Distortion(drive=4.0, mix=0.7), Filter(mode="lowpass", cutoff_hz=140))),
        "hat": Track(name="Warning lamp", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=tl["seed"], sample_rate=SR)
    stems = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}

    stems["tower"] = mono(fn_track("tower"))
    stems["damper"] = mono(fn_track("damper"))
    stems["jolts"] = mono(sum(blip(e["beat"], e["tone"], 0.09, drive=8.0)
                              for e in of("jolt")))
    stems["rattles"] = mono(sum(blip(e["beat"], e["tone"], 0.04) for e in of("rattle")))
    stems["snap"] = mono(sum(blip(e["beat"], e["tone"], 0.12, drive=10.0) for e in of("snap")))
    stems["crash"] = mono(sum(blip(e["beat"], e["tone"], e["durationBeats"] * SPB, drive=14.0) for e in of("crash")))
    stems["floors"] = mono(sum(blip(e["beat"], e["tone"], 0.11, drive=8.0) for e in of("floor")))
    target = {"kick": 0.0, "rumble": -2.0, "tower": 0.0, "damper": -4.0, "jolts": -1.0, "rattles": -10.0, "hat": -14.0,
              "snap": -6.0, "crash": 0.0, "floors": -2.0}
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
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root C (Phrygian), kick_909 on C2 + off-beat rumble on C1")
    for c in tl["chapters"]:
        print(f"bars {c['from'] // 4 + 1:2d}-{c['to'] // 4:2d}  {c['name']:12s} {c['formula']}")
    print("written", out)


if __name__ == "__main__":
    main()
