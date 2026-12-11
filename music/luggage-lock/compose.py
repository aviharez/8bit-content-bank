"""What's Inside a Suitcase Lock? Soundtrack, composed with Audio as Code from public/luggage-lock/timeline.json.

Hard techno, 138.46 BPM (1800/13: 13 frames a beat at 30 fps), F Phrygian, 20 bars (34.67 s), driving straight
16ths. Every note is an event of the sim (plan: docs/plans/luggage-lock.md); the sketch (sketch.py) set the sound:
- kick: short punchy kick_909 = the amber beacon over the carousel flashing; sub: the chord root under it
- bass: the LED strip on the belt edge chasing, rolling 16ths between the kicks (half time in the rule)
- hats: the yellow code marker over the dial window blinking, off-beat 8ths (16ths in the drop)
- lead: a wheel click (digit d plays chord tone d % 6); a screw spinning out, the parts floating apart and snapping
  back, the bar bouncing on its spring, the pulls swinging, the zip running round, the clothes flying out and back
- clunk + clap: the button pushed and blocked (root + octave choked after a 16th)
- ding: a tooth turning green (the chord's 5th, high)
- pops: a screw popping out, the face plate dropping, the parts snapping home, the tabs clicking back in
- mid: the BELT 4 sign glowing with the chord (flashing on the off-beats in the drop)
- chord + clap: the pulls springing out, the lid bursting open, the lid stopping, the lid slamming
- roll: the thumb trembling on the button before the drop
Each pitched note is a tone of its bar's chord and is clipped at the next chord change.

Run from the repo root:  uv run --locked python music/luggage-lock/compose.py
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
from target_sound import bass_track, lead_track, mid_track, render_buses, stab_track  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
PUBLIC = ROOT / "public" / "luggage-lock"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60 / BPM
CHORDS = {k: tuple(v["tones"]) for k, v in tl["chords"].items()}
PROG = tl["chordOfBar"]
EV = tl["events"]


def chord_at(beat):
    return PROG[int(beat // 4)]


def chord_end(beat):
    return (int(beat // 4) + 1) * 4.0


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


def of(inst):
    return [e for e in EV if e["instrument"] == inst]


LEAD_LO = 60
kicks = [Note(pitch=36, start=float(e["beat"]), duration=0.3, velocity=e["velocity"]) for e in of("kick")]
sub = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 32), e["velocity"]) for e in of("sub")]
bass = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 32) + 12 * e["tone"], e["velocity"]) for e in of("bass")]
# the multi-burst clap swells to its attack peak ~28 ms after the note start (check_sync): start it that much early,
# the same for every clap, so the heard hit lands on the frame the picture shows. (check_sync pins metal_hat at +39 ms,
# its window edge; measured directly the hat's onset is on the beat, so the hats are not moved.)
PRE_CLAP = 0.028 * BPM / 60
hats = [note(e["beat"], e["durationBeats"], 60, e["velocity"]) for e in of("hats")]
lead = [note(e["beat"], e["durationBeats"], tone(chord_at(e["beat"]), e["tone"], LEAD_LO), e["velocity"]) for e in of("lead")]
clunk = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 53) + 12 * i, e["velocity"]) for e in of("clunk") for i in range(2)]
ding = [note(e["beat"], e["durationBeats"], tone(chord_at(e["beat"]), 2, 79), e["velocity"]) for e in of("ding")]
pops = [note(e["beat"], e["durationBeats"], tone(chord_at(e["beat"]), e["tone"], 72), e["velocity"]) for e in of("pops")]
mid_lo = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 45), e["velocity"]) for e in of("mid")]
mid_hi = [note(e["beat"], e["durationBeats"], root_in(chord_at(e["beat"]), 45) + 12, e["velocity"]) for e in of("mid")]
chord_v = {i: [note(e["beat"], e["durationBeats"], tone(chord_at(e["beat"]), i, 65), e["velocity"]) for e in of("chord")] for i in range(3)}
clap = [Note(pitch=39, start=round(max(0.0, e["beat"] - PRE_CLAP), 6), duration=0.3, velocity=e["velocity"]) for e in of("clap")]
roll = [note(e["beat"], 0.1, 38, e["velocity"]) for e in of("roll")]

buses = {
    "kick": Track(name="Beacon", instrument="kick_909", gain=1.0, notes=tuple(kicks),
                  tone=Tone(brightness=0.9, decay_seconds=0.16, tuning_semitones=0.0)),
    "sub": Track(name="Sub", instrument="sub_bass", gain=0.8, tone=Tone(brightness=0.4), notes=tuple(sub)),
    "bass": bass_track(bass, name="Belt LEDs"),
    "lead": lead_track(lead, name="Wheels"),
    "clunk": stab_track(clunk, name="Clunk"),
    "ding": stab_track(ding, name="Teeth"),
    "pops": stab_track(pops, name="Parts"),
    "hats": Track(name="Marker", instrument="metal_hat", gain=1.0, notes=tuple(hats),
                  tone=Tone(brightness=0.75, decay_seconds=0.1, tuning_semitones=-1.0)),
    "mid lo": mid_track(mid_lo, name="Sign lo"),
    "mid hi": mid_track(mid_hi, name="Sign hi"),
    **{f"chord {i}": stab_track(chord_v[i], name=f"Burst {i}") for i in range(3)},
    "clap": Track(name="Hit", instrument="clap", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(clap)),
    "roll": Track(name="Thumb", instrument="electronic_snare", gain=1.0, notes=tuple(roll),
                  tone=Tone(brightness=0.6, decay_seconds=0.12, tuning_semitones=0.0)),
}
BOOST = 3.0  # kick and bass forward (CLAUDE.md)
TARGET_DB = {"kick": 0.0, "sub": -6.0 + BOOST, "bass": -5.0 + BOOST, "lead": -3.0, "clunk": -6.0, "ding": -9.0, "pops": -7.0,
             "hats": -10.0, "mid": -11.0, "chord": -8.0, "clap": -11.0, "roll": -10.0}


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
    pitched = lead + bass + sub + mid_lo + mid_hi + clunk + ding + pops + [n for v in chord_v.values() for n in v]
    for n in pitched:
        if n.pitch % 12 not in CHORDS[chord_at(n.start)]:
            raise SystemExit(f"{n.pitch} at {n.start} not in {chord_at(n.start)}")
        if n.start + n.duration > chord_end(n.start) + 1e-6:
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

    def block(b0):
        sel = lambda ns: tuple((round(x.start - b0 * 4, 3), x.pitch) for x in ns if b0 * 4 <= x.start < b0 * 4 + 16)  # noqa: E731
        return sel(lead), sel(bass)
    same = [b + 1 for b in range(0, BARS - 4, 4) if block(b) == block(b + 4)]
    frame_off = max(abs(e["beat"] * tl["framesPerBeat"] - e["frame"]) for e in EV)
    mapping = {inst: len(of(inst)) for inst in sorted({e["instrument"] for e in EV})}
    report = {"loop": loop, "plan": plan, "identical_neighbour_blocks": same, "stem_db_vs_kick": final,
              "harmony": {"pitched_notes": n_pitched, "all_chord_tones": True, "clipped_at_chord_changes": True},
              "sync": {"events": len(EV), "events_by_instrument": mapping, "max_event_off_frame_grid_frames": frame_off}}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")
    for p in plan:
        print(f"{p['section']:6s} bars {p['bars']:5s} {' '.join(p['chords']):20s} balance {p['balance_20_60_150_1k_5k']}  | {p['what']}")
    for bar in range(BARS):
        print(f"bar {bar + 1:2d} {PROG[bar]:3s} lead {[x.pitch for x in lead if bar * 4 <= x.start < bar * 4 + 4]}")
    print("identical neighbouring 4-bar blocks:", same or "none")
    print("stem dB vs kick:", final)
    print("events:", mapping, "| max off frame grid:", round(frame_off, 2))
    print("loop:", loop)


if __name__ == "__main__":
    main()
