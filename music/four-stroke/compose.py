"""Inside Your Engine: soundtrack, composed with Audio as Code from public/four-stroke/timeline.json.

SKETCH (bars 1-8). Hard techno, industrial flavour: 138.46 BPM (1800/13: 13 frames a beat at 30 fps), G Phrygian.
Its own sound against the last three (Crack the Code 163.64 B Phrygian dominant punchy kick + sub; Beat Race 128.57
A Phrygian hard 909; The Beat Factory 150 F Aeolian swoop): a rumble kick, a clipped-sine riser hook, a groove that
the firing order builds (half time -> four on the floor with claps on 2 and 4). Plan: docs/plans/four-stroke.md.

Every note is a sim event, every event something on screen:
- kick (kick_909 driven, tuned to G): a stroke starting in cylinder 1 alone (spark / exhaust opens / intake opens /
  intake shuts); with four cylinders, each spark (1-3-4-2, one a beat)
- clap: the spark on beats 2 and 4 (inner cylinders 3 and 2 in bars 5-8, cylinder 4 in 9-10, cylinder 1 at redline)
- snare (electronic_snare): the climb (bars 11-12), a roll on the sparks, 8ths then 16ths, louder as the block heats
- stab (target-sound stab, one bus per voice): cylinder 1's fireball, held while it glows
- lead (target-sound clipped sine): cylinder 1's gas, blob by blob: smoke out (falling), air + fuel in (rising),
  squeezed on 16ths (rising)
- hats (open_hat): a smoke puff at an exhaust pipe's end (a flame at redline)
- bass (target-sound clipped sine): cylinder 1's crank pulley, one timing bolt past the pointer per quarter stroke
  (8ths, then 16ths), an octave up on the odd bolts; pulse (mid saws dyad): the fireball pulsing; pad (mid saws triad,
  held): the exhaust stacks glowing hot; harm: a second voice under the lead, the same blobs
Each pitched note is a tone of its bar's chord and is clipped at the next chord change.

Run from the repo root:  uv run --locked python music/four-stroke/compose.py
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
from target_sound import bass_track, lead_track, mid_track, render_buses, stab_track  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
PUBLIC = ROOT / "public" / "four-stroke"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
CHORDS = {k: tuple(v["tones"]) for k, v in tl["chords"].items()}
ROOTS = {k: v["root"] for k, v in tl["chords"].items()}
PROG = tl["chordOfBar"]
EV = tl["events"]


def chord_at(beat):
    return PROG[int(beat // 4)]


def chord_end(beat):
    return (int(beat // 4) + 1) * 4.0


def root_in(chord, lo):
    return next(p for p in range(lo, lo + 12) if p % 12 == ROOTS[chord])


def tone_above(chord, idx, lo):
    """idx-th chord tone at or above lo: the register stays put whatever the root."""
    pcs = CHORDS[chord]
    return [p for p in range(lo, lo + 48) if p % 12 in pcs][idx]


def note(beat, length, pitch, vel, pre=0.0):
    """A note on grid beat `beat`, clipped at that beat's chord change; `pre` starts it that many beats early."""
    length = min(length, chord_end(beat) - beat - 0.02)
    start = max(0.0, beat - pre)  # the first note of the loop starts on 0
    return Note(pitch=int(pitch), start=round(start, 6), duration=round(max(0.05, length), 6), velocity=float(vel))


def of(inst):
    return [e for e in EV if e["instrument"] == inst]


kicks = [note(e["beat"], 0.3, 43, e["velocity"]) for e in of("kick")]
claps = [note(e["beat"], 0.3, 39, e["velocity"]) for e in of("clap")]
snares = [note(e["beat"], 0.2, 38, e["velocity"]) for e in of("snare")]
# the clipped low-passed bass and the saw pad swell ~20 ms before their attack peaks (check_sync: kick +2 ms, these +20):
# start them 20 ms early, the same for every note, so the heard attack lands on the frame the picture shows
PRE = 0.020 * BPM / 60
# the pulley's timing bolts: a rolling clipped-sine bass on the root, an octave up on the odd bolts
bass = [note(e["beat"], e["durationBeats"] * 0.6, root_in(chord_at(e["beat"]), 28) + (12 if e["tone"] % 2 else 0), e["velocity"])
        for e in of("bass")]
# the fireball pulsing: a mid saws octave dyad on the root
pulse_lo = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 40), e["velocity"]) for e in of("pulse")]
pulse_hi = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 40) + 12, e["velocity"] * 0.85) for e in of("pulse")]
# the stacks' heat glow: a held mid saws triad, one bus per voice
pad_v = {i: [note(e["beat"], e["durationBeats"] - 0.05, tone_above(chord_at(e["beat"]), i, 48), e["velocity"], PRE) for e in of("pad")]
         for i in range(3)}
# cylinder 1's gas: the lead, and a second voice under it (the same blob, two chord tones lower)
lead = [note(e["beat"], e["durationBeats"], tone_above(chord_at(e["beat"]), e["tone"] + 2, 55), e["velocity"]) for e in of("lead")]
harm = [note(e["beat"], e["durationBeats"], tone_above(chord_at(e["beat"]), e["tone"], 55), e["velocity"] * 0.8) for e in of("lead")]
stab_v = {i: [note(e["beat"], e["durationBeats"] - 0.05, tone_above(chord_at(e["beat"]), i, 67), e["velocity"]) for e in of("stab")]
          for i in range(3)}
hats = [note(e["beat"], 0.1, 60, e["velocity"]) for e in of("hats")]

buses = {
    "kick": Track(name="Spark", instrument="kick_909", gain=1.0, notes=tuple(kicks),
                  tone=Tone(brightness=0.9, decay_seconds=0.26, tuning_semitones=5.6),  # body on D2 (73 Hz), the key's 5th
                  effects=(Filter(mode="highpass", cutoff_hz=40, resonance=0.1), Distortion(drive=9.0, mix=1.0),
                           Filter(mode="highpass", cutoff_hz=38, resonance=0.1), Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
    "bass": bass_track(bass, name="Pulley"),
    "pulse lo": mid_track(pulse_lo, name="Fireball lo"),
    "pulse hi": mid_track(pulse_hi, name="Fireball hi"),
    **{f"pad {i}": mid_track(pad_v[i], name=f"Stacks {i}") for i in range(3)},
    "lead": lead_track(lead, name="Gas"),
    "harm": lead_track(harm, name="Gas under"),
    **{f"stab {i}": stab_track(stab_v[i], name=f"Fire {i}") for i in range(3)},
    "clap": Track(name="Inner", instrument="clap", gain=1.0, tone=Tone(brightness=0.55), notes=tuple(claps)),
    "snare": Track(name="Climb", instrument="electronic_snare", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(snares)),
    "hats": Track(name="Puff", instrument="open_hat", gain=1.0, notes=tuple(hats),
                  tone=Tone(brightness=0.6, decay_seconds=0.12)),
}
BOOST = 3.0  # kick and bass forward (CLAUDE.md)
TARGET_DB = {"kick": 0.0, "bass": -9.0 + BOOST, "pulse": -8.0, "pad": -11.0, "lead": -2.0, "harm": -6.0, "stab": -7.0, "clap": -6.0, "snare": -8.0, "hats": -5.0}


def rms_db(x):
    w = int(0.05 * SR)
    n = len(x) // w
    win = np.sqrt((x[: n * w] ** 2).mean(1).reshape(n, w).mean(1))
    act = win[win > win.max() * 10 ** (-50 / 20)]
    return 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-12)


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def band_balance(x, b0, b1):
    seg = x[int(b0 * 4 * SPB * SR): int(b1 * 4 * SPB * SR)].mean(1)
    s = np.abs(np.fft.rfft(seg)) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    e = np.array([s[(f >= lo) & (f < hi)].sum() for lo, hi in ((20, 60), (60, 150), (150, 1000), (1000, 5000))])
    return np.round(100 * e / e.sum()).astype(int).tolist()


def check_harmony():
    pitched = lead + harm + bass + pulse_lo + pulse_hi + [n for d in (stab_v, pad_v) for v in d.values() for n in v]
    for n in pitched:
        g = round(n.start + PRE, 4) if n.start > 0 else 0.0  # the grid beat a note belongs to (pre-rolled notes start PRE before it)
        if n.pitch % 12 not in CHORDS[chord_at(g)]:
            raise SystemExit(f"{n.pitch} at {n.start} not in {chord_at(g)}")
        if n.start + n.duration > chord_end(g) + 1e-6:
            raise SystemExit(f"{n.pitch} at {n.start} rings over the chord change")
    return len(pitched)


def main():
    n_pitched = check_harmony()
    _, raw = render_buses(buses, BPM, BEATS, seed=tl["seed"], sample_rate=SR)
    n = max(len(v) for v in raw.values())
    stems = {}
    for k, v in raw.items():
        g = k.split(" ")[0]
        stems[g] = stems.get(g, 0) + np.pad(v, ((0, n - len(v)), (0, 0)))
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] *= 10 ** ((TARGET_DB[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    scale = 0.5 / np.abs(mix).max()
    mix *= scale
    wav = PUBLIC / "track.wav"
    write_wav(wav, mix)
    loop = finish_loop(wav, BEATS * SPB)
    for k, v in stems.items():
        write_wav(OUT / "stems" / f"{k}.wav", v * scale)
    final = {k: round(rms_db(v * scale) - rms_db(stems["kick"] * scale), 1) for k, v in stems.items()}
    plan = [{"section": s["id"], "bars": f"{s['fromBar'] + 1}-{s['toBar']}", "chords": PROG[s["fromBar"]:s["toBar"]],
             "what": s["what"], "balance_20_60_150_1k_5k": band_balance(mix, s["fromBar"], s["toBar"])} for s in tl["sections"]]
    mapping = {inst: len(of(inst)) for inst in sorted({e["instrument"] for e in EV})}
    report = {"loop": loop, "plan": plan, "stem_db_vs_kick": final,
              "harmony": {"pitched_notes": n_pitched, "all_chord_tones": True, "clipped_at_chord_changes": True},
              "sync": {"events": len(EV), "events_by_instrument": mapping}}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")
    for p in plan:
        print(f"{p['section']:5s} bars {p['bars']:5s} {' '.join(p['chords']):14s} balance {p['balance_20_60_150_1k_5k']}  | {p['what']}")
    for bar in range(BARS):
        print(f"bar {bar + 1:2d} {PROG[bar]:3s} lead {[x.pitch for x in lead if bar * 4 <= x.start < bar * 4 + 4]}")
    print("stem dB vs kick:", final)
    print("events:", mapping)
    print("loop:", loop)


if __name__ == "__main__":
    main()
