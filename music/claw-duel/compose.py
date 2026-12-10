"""Red vs Blue: Claw Duel. Soundtrack, composed with Audio as Code from public/claw-duel/timeline.json.

Hard techno, 150 BPM (12 frames a beat at 30 fps), C# Aeolian, 24 bars (38.4 s). Every note is an event of the sim
(plan: docs/plans/claw-duel.md); the sketch (sketch.py) set the sound:
- kick: swoop on C#2 = the gantry's ka-chunk on every beat (both claws jolt, the marquee edges flash); a dropper's
  landing on its downbeat. Silent in bar 16 (held breath)
- lead (red claw) / blue (blue claw, an octave up): one note per move. The gantry position is the note: idx 0 over
  the chute, idx 5 by the divider. Stepper's 8th steps + held stop = the call; the dropper's 16th carry = the answer
- grab: the prongs closing (a stab), opening on the release, a whiff (low, soft), a prize slipping out (falling notes)
- bass: the claws bobbing up on their cables on the off-beats; the winch lifting on 16ths; rolling 16ths in the drop
- hats: the chaser lights on the control ledge; the prizes raining back in bar 22
- mid: the glass boxes glowing with the chord; the marquees flashing on the off-beats (build, drop)
- clap: a prize landing in the chute (the door flap, a score lamp); chord stab: the marquee flooding on the win and
  every jackpot; clunk: a prize hitting the lip; roll: the claw trembling over the chute in bar 16
Each pitched note is a tone of its bar's chord and is clipped at the next chord change.

Run from the repo root:  uv run --locked python music/claw-duel/compose.py
"""

import json
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "music" / "_shared"))

from audio_as_code import Note, Tone, Track  # noqa: E402
from mastering import finish_loop  # noqa: E402
from swoop import swoop_hits, swoop_track  # noqa: E402
from target_sound import bass_track, lead_track, mid_track, render_buses, stab_track  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
PUBLIC = ROOT / "public" / "claw-duel"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
CHORDS = {k: tuple([v["root"]] + [t for t in v["tones"] if t != v["root"]]) for k, v in tl["chords"].items()}
PROG = tl["chordOfBar"]
EV = tl["events"]


def chord_at(beat):
    return PROG[int(beat // 4)]


def chord_end(beat):
    bar = int(beat // 4)
    while bar + 1 < BARS and PROG[bar + 1] == PROG[bar]:
        bar += 1
    return (bar + 1) * 4.0


def root_in(chord, lo):
    return next(p for p in range(lo, lo + 12) if p % 12 == CHORDS[chord][0])


def tone(chord, idx, lo):
    """idx-th chord tone stacked up from the root in [lo, lo+12)."""
    r = root_in(chord, lo)
    ch = CHORDS[chord]
    ivs = sorted((pc - ch[0]) % 12 for pc in ch)
    return r + 12 * (idx // 3) + ivs[idx % 3]


def note(beat, length, pitch, vel):
    length = min(length, chord_end(beat) - beat - 0.02)
    return Note(pitch=int(pitch), start=round(beat, 6), duration=round(max(0.05, length), 6), velocity=float(vel))


def of(inst, team=None):
    return [e for e in EV if e["instrument"] == inst and (team is None or e.get("team") == team)]


LEAD_LO = 56
LEN = {"step": 0.42, "stop": None, "carry": 0.22, "lift": 0.22, "hang": None, "creep": 0.22, "aim": 0.22, "lamp-out": None}


def melody(inst, lo):
    out = []
    for e in of(inst):
        ln = LEN[e["action"]] or e["durationBeats"] - 0.04
        out.append(note(e["beat"], ln, tone(chord_at(e["beat"]), e["idx"], lo), e["velocity"]))
    return out


red = melody("lead", LEAD_LO)
blue = melody("blue", LEAD_LO + 12)
grab = {"red": [], "blue": []}
for e in of("grab"):
    ch = chord_at(e["beat"])
    if e["action"] == "grab":
        p = tone(ch, 3, 64)
    elif e["action"] == "whiff":
        p = tone(ch, 0, 52)
    elif e["action"] == "release":
        p = tone(ch, 4, 64)
    else:  # slip: the prize falling back out, three falling notes
        p = tone(ch, e["idx"], 64)
    # slip notes are 16ths in a row: a short gap before the next, so each is heard (and measured) as its own attack
    grab[e["team"]].append(note(e["beat"], 0.14 if e["action"] == "slip" else 0.2, p, e["velocity"]))
bass = [note(e["beat"], 0.2, root_in(chord_at(e["beat"]), 28) + 12 * e.get("idx", 0), e["velocity"]) for e in of("bass")]
hats = [note(e["beat"], 0.06, 60, e["velocity"]) for e in of("hats")]
mid_lo = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 45), e["velocity"]) for e in of("mid")]
mid_hi = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 45) + 12, e["velocity"]) for e in of("mid")]
chord_v = {i: [note(e["beat"], 0.7, tone(chord_at(e["beat"]), i, 64), e["velocity"]) for e in of("chord")] for i in range(3)}
clunk_v = {i: [note(e["beat"], 0.22, root_in(chord_at(e["beat"]), 52) + 12 * i, e["velocity"] * (1 - 0.1 * i)) for e in of("clunk")]
           for i in range(2)}
clap = [note(e["beat"], 0.3, 39, e["velocity"]) for e in of("clap")]
roll = [note(e["beat"], 0.1, 38, e["velocity"]) for e in of("roll")]
kick_steps = [round(e["beat"] * 4) for e in of("kick")]

buses = {
    "kick": swoop_track(swoop_hits(kick_steps, end_step=BEATS * 4), name="Gantry", pitch=37),
    "bass": bass_track(bass, name="Winch"),
    "red": lead_track(red, name="Red claw"),
    "blue": stab_track(blue, name="Blue claw"),
    "grab red": stab_track(grab["red"], name="Red prongs"),
    "grab blue": stab_track(grab["blue"], name="Blue prongs"),
    "hats": Track(name="Chaser", instrument="metal_hat", gain=1.0, notes=tuple(hats),
                  tone=Tone(brightness=0.75, decay_seconds=0.1, tuning_semitones=1.0)),
    "mid lo": mid_track(mid_lo, name="Glow lo"),
    "mid hi": mid_track(mid_hi, name="Glow hi"),
    **{f"chord {i}": stab_track(chord_v[i], name=f"Jackpot {i}") for i in range(3)},
    **{f"clunk {i}": stab_track(clunk_v[i], name=f"Lip {i}") for i in range(2)},
    "clap": Track(name="Chute", instrument="clap", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(clap)),
    "roll": Track(name="Tremble", instrument="electronic_snare", gain=1.0, notes=tuple(roll),
                  tone=Tone(brightness=0.6, decay_seconds=0.12, tuning_semitones=0.0)),
}
BOOST = 3.0  # kick and bass forward (CLAUDE.md)
TARGET_DB = {"kick": 0.0, "bass": -7.0 + BOOST, "red": -4.0, "blue": -5.0, "grab": -9.0, "hats": -9.0,
             "mid": -11.0, "chord": -8.0, "clunk": -7.0, "clap": -7.0, "roll": -9.0}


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
    pitched = red + blue + grab["red"] + grab["blue"] + bass + mid_lo + mid_hi + \
        [n for v in chord_v.values() for n in v] + [n for v in clunk_v.values() for n in v]
    for n in pitched:
        if n.pitch % 12 not in CHORDS[chord_at(n.start)]:
            raise SystemExit(f"{n.pitch} at {n.start} not in {chord_at(n.start)}")
        if n.start + n.duration > chord_end(n.start) + 1e-6:
            raise SystemExit(f"{n.pitch} at {n.start} rings over the chord change")
    both = {round(n.start * 4) for n in red} & {round(n.start * 4) for n in blue}
    if both:
        raise SystemExit(f"red and blue on the same 16th: {sorted(both)}")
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

    def block(b0):
        sel = lambda ns: tuple((round(x.start - b0 * 4, 3), x.pitch) for x in ns if b0 * 4 <= x.start < b0 * 4 + 16)  # noqa: E731
        return sel(red + blue), sel(bass)
    same = [b + 1 for b in range(0, BARS - 4, 4) if block(b) == block(b + 4)]
    frame_off = max(abs(e["beat"] * tl["framesPerBeat"] - e["frame"]) for e in EV)
    mapping = {inst: len(of(inst)) for inst in sorted({e["instrument"] for e in EV})}
    report = {"loop": loop, "plan": plan, "identical_neighbour_blocks": same, "stem_db_vs_kick": final,
              "harmony": {"pitched_notes": n_pitched, "all_chord_tones": True, "clipped_at_chord_changes": True},
              "sync": {"events": len(EV), "events_by_instrument": mapping, "max_event_off_frame_grid_frames": frame_off}}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")
    for p in plan:
        print(f"{p['section']:8s} bars {p['bars']:5s} {' '.join(p['chords']):22s} balance {p['balance_20_60_150_1k_5k']}  | {p['what']}")
    for bar in range(BARS):
        r = [x.pitch for x in red if bar * 4 <= x.start < bar * 4 + 4]
        b = [x.pitch for x in blue if bar * 4 <= x.start < bar * 4 + 4]
        print(f"bar {bar + 1:2d} {PROG[bar]:3s} red {r} blue {b}")
    print("identical neighbouring 4-bar blocks:", same or "none")
    print("stem dB vs kick:", final)
    print("events:", mapping, "| max off frame grid:", round(frame_off, 2))
    print("loop:", loop)


if __name__ == "__main__":
    main()
