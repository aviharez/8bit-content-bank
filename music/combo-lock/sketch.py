"""Crack the Code: 8-bar music sketch for the owner's go/no-go (bars 9-16 of docs/plans/combo-lock.md), before the build.

Scripted notes, no sim yet. Hard techno, 163.64 BPM (1800/11: 11 frames a beat at 30 fps), B Phrygian dominant.
Bars 1-4 = crack it (Am C Em C): one wheel per bar rolls on 8ths and stops on its code digit (beat 4; wheel 4 rolls
on 16ths and stops on beat 3, then a snare roll as the shackle strains). Bars 5-8 = drop (B C Am C): the shackle
springs open on bar 5 beat 1, and every bar the wheels roll into the code 3 7 0 5 one per beat on 16ths
(pass, pass, STOP held on the off-beat 8th).

- kick: short punchy kick_909 (the shackle tug / the open lock knocking the chest) + a separate sub on the root
- lead: the turning wheel; digit d plays chord tone d % 6 (root, 3rd, 5th, root+8va, ...)
- hats: every digit click; set stabs: one held chord tone per set wheel (a chord growing 1 -> 4)
- bass: the sleeve under the turning wheel, root on 8ths (build), off-beat 8th + 16th (drop)
- mid saws: the notch line glow, louder per set wheel; chord stab + clap: the shackle opening / chest light

Run: uv run --locked python music/combo-lock/sketch.py [out.wav]
"""

import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "music" / "_shared"))

from audio_as_code import Distortion, Filter, Note, Tone, Track  # noqa: E402
from mastering import finish_loop  # noqa: E402
from target_sound import bass_track, lead_track, mid_track, render_buses, stab_track  # noqa: E402

BPM = 1800 / 11  # 163.636...
SR = 48000
BARS = 8
BEATS = BARS * 4
SPB = 60 / BPM
CODE = (3, 7, 0, 5)

# pitch classes, root first. B Phrygian dominant: B C D# E F# G A
CHORDS = {"B": (11, 3, 6), "C": (0, 4, 7), "Am": (9, 0, 4), "Em": (4, 7, 11)}
PROG = ["Am", "C", "Em", "C", "B", "C", "Am", "C"]


def chord_at(beat):
    return PROG[int(beat // 4)]


def chord_end(beat):
    return (int(beat // 4) + 1) * 4.0  # chords change every bar


def root_in(chord, lo):
    return next(p for p in range(lo, lo + 12) if p % 12 == CHORDS[chord][0])


def tone(chord, idx, lo):
    """idx-th chord tone stacked up from the root in [lo, lo+12)."""
    r = root_in(chord, lo)
    ch = CHORDS[chord]
    ivs = [(pc - ch[0]) % 12 for pc in ch]
    return r + 12 * (idx // 3) + ivs[idx % 3]


def note(beat, length, pitch, vel):
    length = min(length, chord_end(beat) - beat - 0.02)
    return Note(pitch=int(pitch), start=round(beat, 6), duration=round(max(0.05, length), 6), velocity=float(vel))


LEAD_LO = 55  # lead roots G3..F#4 (Em on E4), top tone (idx 5) at most root + 19
lead, hats, bass, sub, kicks, roll, clap = [], [], [], [], [], [], []
sets = {i: [] for i in range(4)}
mid_lo, mid_hi = [], []
chord_v = {i: [] for i in range(3)}


def click(beat, digit, length, vel):
    ch = chord_at(beat)
    lead.append(note(beat, length, tone(ch, digit % 6, LEAD_LO), vel))
    hats.append(note(beat, 0.06, 60, 0.9 if vel > 0.8 else 0.5))


# --- build, bars 1-4: wheel n is cracked in bar n
set_at = {}
for w in range(4):
    bar0 = w * 4
    if w < 3:  # 6 digits pass on 8ths, the code digit stops on beat 4 and holds
        steps = [(bar0 + k * 0.5, (CODE[w] - 6 + k) % 10) for k in range(6)]
        stop = bar0 + 3.0
    else:  # wheel 4 hurries: 16ths, stops on beat 3, then the shackle strains (snare roll)
        steps = [(bar0 + k * 0.25, (CODE[w] - 8 + k) % 10) for k in range(8)]
        stop = bar0 + 2.0
    for b, d in steps:
        click(b, d, 0.22, 0.7)
    click(stop, CODE[w], 1.0, 1.0)
    set_at[w] = stop
    # the sleeve steps: bass on the root per step, an octave up on the stop
    for b, _ in steps:
        bass.append(note(b, 0.2, root_in(chord_at(b), 33), 0.8))
    bass.append(note(stop, 0.4, root_in(chord_at(stop), 33) + 12, 1.0))
for k in range(8):  # bar 4 beats 3-4: snare roll, rising
    roll.append(note(14 + k * 0.25, 0.1, 38, 0.45 + 0.07 * k))

# --- drop, bars 5-8: wheel i rolls into its code digit during beat i (pass, pass, STOP held on the off-beat 8th)
for bar in range(4, 8):
    for w in range(4):
        b0 = bar * 4 + w
        up = bar % 2 == 0  # call: roll up into the digit; answer: roll down into it
        seq = [(CODE[w] - 2) % 10, (CODE[w] - 1) % 10] if up else [(CODE[w] + 2) % 10, (CODE[w] + 1) % 10]
        click(b0, seq[0], 0.2, 0.75)
        click(b0 + 0.25, seq[1], 0.2, 0.75)
        click(b0 + 0.5, CODE[w], 0.45, 1.0)
        bass.append(note(b0 + 0.5, 0.22, root_in(chord_at(b0), 33), 0.95))
        bass.append(note(b0 + 0.75, 0.2, root_in(chord_at(b0), 33) + 12 * (w % 2), 0.8))

# --- kick: the shackle tug on every beat (build), the open lock knocking the chest (drop); sub on the root
for b in range(BEATS):
    if b in (14, 15):  # the shackle strains under the snare roll
        continue
    kicks.append(note(b, 0.3, 45, 1.0))
    sub.append(note(b, 0.3, root_in(chord_at(b), 28), 1.0))

# --- set stabs: each set wheel holds its chord tone (root, 3rd, 5th, root+8va), re-struck on every new chord
for bar in range(BARS):
    for w in range(4):
        if set_at[w] >= bar * 4 + 4:
            continue
        b = max(set_at[w], bar * 4)
        sets[w].append(note(b, chord_end(b) - b, tone(PROG[bar], w, 71), 0.85))

# --- notch line glow: held octave dyad, louder per set wheel
for bar in range(BARS):
    n_set = sum(1 for w in range(4) if set_at[w] < bar * 4 + 4)
    r = root_in(PROG[bar], 45)
    v = 0.35 + 0.15 * n_set
    mid_lo.append(note(bar * 4, 4, r, v))
    mid_hi.append(note(bar * 4, 4, r + 12, v))

# --- drop: the chest light pulses on every bar's beat 1 (bar 5: the shackle springs open): chord stab + clap
for bar in range(4, 8):
    for i in range(3):
        chord_v[i].append(note(bar * 4, 0.75, tone(PROG[bar], i, 64), 1.0))
    clap.append(note(bar * 4, 0.3, 39, 1.0))
for bar in range(4, 8):  # backbeat clap on beat 3: the hand slaps the open shackle round
    clap.append(note(bar * 4 + 2, 0.3, 39, 0.8))

buses = {
    "kick": Track(name="Shackle", instrument="kick_909", gain=1.0, notes=tuple(kicks),
                  tone=Tone(brightness=0.9, decay_seconds=0.16, tuning_semitones=0.0),
                  effects=(Filter(mode="highpass", cutoff_hz=45, resonance=0.1), Distortion(drive=6.0, mix=1.0),
                           Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
    "sub": Track(name="Sub", instrument="sub_bass", gain=0.8, tone=Tone(brightness=0.4), notes=tuple(sub),
                 release_seconds=0.03, effects=(Filter(mode="lowpass", cutoff_hz=120, resonance=0.2),)),
    "bass": bass_track(bass, name="Sleeve"),
    "lead": lead_track(lead, name="Wheel"),
    "hats": Track(name="Clicks", instrument="metal_hat", gain=1.0, notes=tuple(hats),
                  tone=Tone(brightness=0.75, decay_seconds=0.1, tuning_semitones=-1.0)),
    **{f"set {w}": stab_track(sets[w], name=f"Set {w + 1}") for w in range(4)},
    "mid lo": mid_track(mid_lo, name="Line lo"),
    "mid hi": mid_track(mid_hi, name="Line hi"),
    **{f"chord {i}": stab_track(chord_v[i], name=f"Open {i}") for i in range(3)},
    "clap": Track(name="Chest", instrument="clap", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(clap)),
    "roll": Track(name="Strain", instrument="electronic_snare", gain=1.0, notes=tuple(roll),
                  tone=Tone(brightness=0.6, decay_seconds=0.12, tuning_semitones=0.0)),
}
BOOST = 3.0  # kick and bass forward (CLAUDE.md)
TARGET_DB = {"kick": 0.0, "sub": -9.0 + BOOST, "bass": -8.0 + BOOST, "lead": -4.0, "hats": -7.0, "set": -9.0,
             "mid": -10.0, "chord": -7.0, "clap": -7.0, "roll": -9.0}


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


def main():
    pitched = lead + bass + sub + mid_lo + mid_hi + [n for v in sets.values() for n in v] + \
        [n for v in chord_v.values() for n in v]
    for n in pitched:
        if n.pitch % 12 not in CHORDS[chord_at(n.start)]:
            raise SystemExit(f"{n.pitch} at {n.start} not in {chord_at(n.start)}")
        if n.start + n.duration > chord_end(n.start) + 1e-6:
            raise SystemExit(f"{n.pitch} at {n.start} rings over the chord change")
    _, raw = render_buses(buses, BPM, BEATS, seed=5, sample_rate=SR)
    n = max(len(v) for v in raw.values())
    stems = {}
    for k, v in raw.items():
        g = k.split(" ")[0]
        stems[g] = stems.get(g, 0) + np.pad(v, ((0, n - len(v)), (0, 0)))
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] *= 10 ** ((TARGET_DB[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    norm = 0.5 / np.abs(mix).max()
    mix *= norm
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "music" / "combo-lock" / "output" / "sketch.wav"
    write_wav(out, mix)
    for k, v in stems.items():
        write_wav(out.parent / "sketch-stems" / f"{k}.wav", v * norm)
    print(finish_loop(out, BEATS * SPB))
    print(f"{BPM:.2f} BPM, {BEATS * SPB:.2f} s; lead {len(lead)} bass {len(bass)} kicks {len(kicks)} "
          f"sets {[len(v) for v in sets.values()]} claps {len(clap)} roll {len(roll)}")
    for bar in range(BARS):
        ln = [n.pitch for n in lead if bar * 4 <= n.start < bar * 4 + 4]
        print(f"bar {bar + 9:2d} {PROG[bar]:3s} lead {ln}")
    print("written", out)


if __name__ == "__main__":
    main()
