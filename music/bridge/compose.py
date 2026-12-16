"""Why Bridges Fall (E16): the score is read from public/bridge/timeline.json (sims/bridge.ts).

The sound is the owner-approved sketch v1 (music/bridge/sketch.py: D Phrygian dominant, 150 BPM, a short kick_909 on
D2 kept on all through, an acid bass whose filter opens with the wind). Every sound has its picture:
- kick: a gust hits the deck (wind streaks burst, the deck dips); in the collapse a piece is let go on the beat and
  splashes on the &; the splash at bar 21; then a ripple ring on every beat
- bass (acid_bass 16ths, e/&/a): the main cables humming (they glow and buzz), sharper as WIND rises
- hat: the red lamps on the tower tops; snare roll: the deck shuddering (bars 15-16)
- lead (numpy function voices, y = semitones above D4, x = beats; the monitor draws the same functions):
  wind (the deck bobbing), swing, twist, strain, dive, fall (a piece falling), ripple, wind_end
- counter: the end pieces still swinging (the swing line an octave up, bars 18-20)
- snap: one blip per hanger snapping (gaps halving); splash: the end pieces and cables hitting the river
Run from the repo root:  uv run --locked python music/bridge/compose.py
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
PUBLIC = ROOT / "public" / "bridge"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
N = int(BEATS * SPB * SR) + SR
ROOT_HZ = tl["rootHz"]  # D4
WIND = tl["wind"]
EV = tl["events"]
PD = [0, 1, 4, 5, 7, 8, 10]  # Phrygian dominant


def of(instr):
    return [e for e in EV if e["instrument"] == instr]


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


FNS = {
    "wind": (lambda x0: wind(x0), dict(env=env_beat)),
    "wind_end": (lambda x0: wind(x0), dict(env=env_beat)),
    "swing": (lambda x0: swing, dict(env=env_8th)),
    "twist": (lambda x0: twist, dict(drive=7.0, env=env_8th)),
    "strain": (lambda x0: strain, dict(drive=6.0, env=env_16th)),
    "dive": (lambda x0: (lambda x: dive(x, x0)), dict(drive=12.0, octave_layer=0.3, gain=0.9)),
    "fall": (lambda x0: fall, dict(drive=10.0, env=env_beat)),
    "ripple": (lambda x0: ripple, dict(drive=5.0, env=env_ripple)),
    "swing_high": (lambda x0: (lambda x: swing(x - 48) + 12), dict(drive=5.0, octave_layer=0.3, env=env_8th)),
}


def fn_track(instr):
    out = np.zeros(N)
    for e in of(instr):
        make, kw = FNS[e["fn"]]
        kw = dict(kw)
        gain = kw.pop("gain", 1.0)
        out += gain * voice(make(e["beat"]), e["beat"], e["beat"] + e["durationBeats"], **kw)
    return out


def main():
    kick = [Note(pitch=36, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("kick")]
    bass_by_bar = {}
    for e in of("bass"):
        bass_by_bar.setdefault(int(e["beat"] // 4), []).append(
            Note(pitch=e["tone"], start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]))
    snare = [Note(pitch=38, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("snare")]
    hats = [Note(pitch=80, start=e["beat"], duration=e["durationBeats"], velocity=e["velocity"]) for e in of("hat")]
    acid = dict(brightness=0.82, resonance=0.6, filter_env_octaves=2.2, filter_decay_seconds=0.12)
    buses = {
        "kick": Track(name="Deck", instrument="kick_909", gain=1.0, notes=tuple(kick),
                      tone=Tone(brightness=0.9, decay_seconds=0.16, tuning_semitones=2.9),  # body measured 71.8 Hz (D2)
                      effects=(Distortion(drive=10.0, mix=1.0), Filter(mode="highpass", cutoff_hz=45, resonance=0.1),
                               Filter(mode="lowpass", cutoff_hz=4500, resonance=0.1))),
        **{f"bass {bar}": Track(name=f"Cables {bar}", instrument="acid_bass", gain=1.0, notes=tuple(ns),
                                release_seconds=0.02, tone=Tone(cutoff_hz=250 + 1800 * WIND[bar], **acid),
                                effects=(Distortion(drive=3.5, mix=1.0), Filter(mode="highpass", cutoff_hz=45, resonance=0.1)))
           for bar, ns in sorted(bass_by_bar.items())},
        "snare": Track(name="Shudder", instrument="electronic_snare", gain=0.8, notes=tuple(snare)),
        "hat": Track(name="Tower lamps", instrument="metal_hat", gain=0.5, notes=tuple(hats)),
    }
    _, raw = render_buses(buses, BPM, BEATS, seed=tl["seed"], sample_rate=SR)
    raw = {k: np.pad(v, ((0, max(0, N - len(v))), (0, 0)))[:N] for k, v in raw.items()}
    stems = {k: v for k, v in raw.items() if not k.startswith("bass")}
    stems["bass"] = sum(v for k, v in raw.items() if k.startswith("bass"))

    stems["lead"] = mono(fn_track("lead"))
    stems["counter"] = mono(fn_track("counter"))
    stems["snap"] = mono(sum(blip(e["beat"], e["tone"], length=0.05, drive=7.0) for e in of("snap")))
    stems["splash"] = mono(sum(blip(e["beat"], e["tone"], length=1.0, drive=14.0) for e in of("splash")))
    target = {"kick": 0.0, "bass": -5.0, "snare": -10.0, "hat": -11.0, "lead": -4.0, "counter": -9.0,
              "snap": -7.0, "splash": 0.0}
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
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.1f} s, root D (Phrygian dominant), short kick_909 on D2, acid 16ths")
    for c in tl["chapters"]:
        print(f"bars {c['from'] // 4 + 1:2d}-{c['to'] // 4:2d}  {c['name']:12s} {c['formula']}")
    print("written", out)


if __name__ == "__main__":
    main()
