"""Color Maze Race (episode 1): soundtrack, composed with Audio as Code.

The Color Maze Race series is a free race: the owner asked for a good techno track with a solid bass, not a score
synced to every bounce (2026-12-11). The track is laid out against the race's big moments only. The picture opens
the gate 25.5 sixteenths in, the build starts as green hammers the last brick wall (bar 21), and green crosses the
line on the downbeat of bar 25, where the drop lands.

Hard techno at 163.64 BPM (11 frames a beat, 32 bars, 47 s), A Phrygian, in the clipped-sine family of the target
sound (target_sound.py) with a hard kick_909. Against the last three it differs:

| Video       | Tempo  | Key       | Kick  | Groove                  |
|-------------|--------|-----------|-------|-------------------------|
| Top Battle  | 128.57 | C Aeolian | 909   | bouncy off-beat         |
| Claw Duel   | 150    | F# minor  | 909   | chaser 8ths             |
| Sewing      | 150    | D Aeolian | swoop | rolling acid            |
| Color Maze  | 163.64 | A Phrygian| 909   | fast rolling 16th bass  |

Color Maze differs on tempo and key, and on its groove: a fast rolling 16th bass with Phrygian half-step pickups.

Sections (bars, 1-based):
- 1-4 start: kick, rolling bass, hook A
- 5-12 race: hats, hook A' then B
- 13-20 race: new chords, hook B, clap, mid stabs
- 21-24 build: snare roll, rising hook
- 25-28 drop: the win; hook high with a harmony, saw stabs
- 29-31 results: the four stand on the finish pad and the results card comes in; hook A' over the full groove
- 32 end: one last kick and a held stab chord (this series does not loop)

Run from the repo root:  uv run --locked python music/color-maze/compose.py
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
PUBLIC = ROOT / "public" / "color-maze"
SR = 48000
BPM = 1800 / 11
BARS = 32
BEATS = BARS * 4
SPB = 60 / BPM

A, BB, C, D, E, F, G = 9, 10, 0, 2, 4, 5, 7
CH = {"Am": (A, C, E), "Bb": (BB, D, F), "Gm": (G, BB, D), "Dm": (D, F, A), "F": (F, A, C), "C": (C, E, G)}
SECTIONS = [  # (name, first bar (0-based), bars, chords one per bar)
    ("start", 0, 4, ["Am", "Am", "Bb", "Am"]),
    ("race A", 4, 8, ["Am", "Am", "Bb", "Am", "Am", "Am", "Gm", "Bb"]),
    ("race B", 12, 8, ["Dm", "Dm", "Bb", "Am", "Dm", "Dm", "Gm", "Am"]),
    ("build", 20, 4, ["Bb", "Bb", "C", "C"]),
    ("drop", 24, 4, ["Am", "Bb", "F", "Gm"]),
    ("results", 28, 3, ["Am", "F", "Bb"]),
    ("end", 31, 1, ["Am"]),
]
CHORD = [c for _, _, _, cs in SECTIONS for c in cs]
SECTION_OF = [name for name, _, n, _ in SECTIONS for _ in range(n)]
assert len(CHORD) == BARS


def tones(ch, lo):
    """the chord's tones upward from pitch lo, two octaves"""
    return [p for p in range(lo, lo + 25) if p % 12 in CH[ch]]


def chord_end(beat):
    bar = int(beat // 4)
    c = CHORD[bar]
    while bar < BARS and CHORD[bar] == c:
        bar += 1
    return bar * 4.0


def N(beat, length, pitch, vel=0.9, clip=True):
    if clip:
        length = min(length, chord_end(beat) - beat - 0.02)
    return Note(pitch=int(pitch), start=round(beat, 6), duration=round(max(0.05, length), 6), velocity=float(min(1, max(0.05, vel))))


# ---------------------------------------------------------------- drums
kick, hats, clap, roll, crash = [], [], [], [], []
for bar in range(BARS):
    sec = SECTION_OF[bar]
    for b in range(4):
        beat = bar * 4 + b
        if sec == "build" and bar == 23 and b >= 2:
            continue  # two beats of air before the drop
        if sec == "end" and b > 0:
            continue
        kick.append(N(beat, 0.4, 45, 1.0, False))
        if (sec != "start" or bar >= 2) and sec != "end":
            hats.append(N(beat + 0.5, 0.1, 42, 0.85, False))  # the main hat on the off-beat
        if sec in ("race B", "drop", "results") and b in (1, 3):
            clap.append(N(beat, 0.3, 39, 0.8, False))
    if sec == "build":
        step = 1.0 if bar == 20 else 0.5 if bar == 21 else 0.25
        k = 0.0
        while k < 4 and not (bar == 23 and k >= 2):
            roll.append(N(bar * 4 + k, 0.12, 38, 0.45 + 0.5 * (bar - 20 + k / 4) / 4, False))
            k += step
crash = [N(24 * 4, 2.0, 49, 1.0, False), N(31 * 4, 3.0, 49, 1.0, False)]

# ---------------------------------------------------------------- bass: rolling 16ths on the root, Phrygian pickups
def root(ch):
    p = 45 + (CH[ch][0] - A) % 12  # A2 (110 Hz) and up to E3: a phone speaker plays it
    return p - 12 if p > 52 else p


bass = []
for bar in range(BARS):
    ch, sec = CHORD[bar], SECTION_OF[bar]
    r = root(ch)
    if sec == "end":
        bass.append(N(bar * 4, 2.0, r, 1.0))
        continue
    for b in range(4):
        beat = bar * 4 + b
        if bar == 23 and b >= 2:
            continue
        if sec == "build" and bar < 22:
            bass.append(N(beat + 0.5, 0.4, r, 0.95))  # the build thins to off-beat 8ths, then rolls back in
            continue
        for s in (1, 2, 3):  # the kick owns the first 16th of each beat
            p = r + 12 if (s == 2 and b % 2 == 1 and sec in ("race B", "drop", "results")) else r
            if b == 3 and s == 3 and bar % 2 == 1 and CHORD[min(bar + 1, BARS - 1)] == ch:
                p = r + 1  # the half step above the root: the Phrygian pickup into the next bar
            bass.append(N(beat + s / 4, 0.22, p, 0.85 if s != 2 else 1.0))

# ---------------------------------------------------------------- hook: call and answer, chord tones only
# (16th position in the bar, tone index above A4-ish, length in 16ths)
HOOK = {
    "A": ([(0, 0, 2), (2, 1, 2), (4, 2, 1), (6, 1, 2), (8, 3, 2), (11, 2, 2), (14, 1, 2)],
          [(0, 2, 2), (3, 1, 1), (4, 0, 2), (8, 1, 2), (10, 2, 2), (12, 0, 4)]),
    "A'": ([(0, 0, 2), (2, 1, 2), (4, 2, 1), (6, 1, 2), (8, 3, 2), (11, 2, 2), (14, 3, 2)],
           [(0, 4, 3), (3, 3, 1), (4, 2, 2), (6, 1, 2), (8, 2, 2), (10, 1, 2), (12, 2, 4)]),
    "B": ([(0, 3, 3), (3, 2, 1), (4, 3, 2), (6, 4, 2), (8, 3, 4), (12, 2, 2), (14, 1, 2)],
          [(0, 2, 2), (2, 1, 2), (4, 0, 4), (10, 1, 2), (12, 2, 2), (14, 3, 2)]),
    "rise": ([(0, 0, 2), (2, 1, 2), (4, 2, 2), (6, 3, 2), (8, 1, 2), (10, 2, 2), (12, 3, 2), (14, 4, 2)],
             [(0, 2, 2), (2, 3, 2), (4, 4, 2), (6, 5, 2), (8, 3, 2), (10, 4, 2), (12, 5, 2), (14, 6, 2)]),
    "D": ([(0, 3, 2), (2, 4, 2), (4, 5, 3), (7, 4, 1), (8, 3, 2), (10, 4, 2), (12, 2, 4)],
          [(0, 3, 2), (2, 2, 2), (4, 3, 3), (7, 4, 1), (8, 5, 4), (12, 4, 2), (14, 3, 2)]),
}
HOOK_OF_BAR = []
for bar in range(BARS):
    sec, i = SECTION_OF[bar], bar
    if sec == "start":
        HOOK_OF_BAR.append("A")
    elif sec == "race A":
        HOOK_OF_BAR.append("A'" if (i - 4) // 4 == 0 else "B")
    elif sec == "race B":
        HOOK_OF_BAR.append("B" if (i - 12) // 4 == 0 else "A'")
    elif sec == "build":
        HOOK_OF_BAR.append("rise")
    elif sec == "drop":
        HOOK_OF_BAR.append("D")
    elif sec == "results":
        HOOK_OF_BAR.append("A'")
    else:
        HOOK_OF_BAR.append("-")

lead, harmony = [], []
for bar in range(BARS):
    name, ch, sec = HOOK_OF_BAR[bar], CHORD[bar], SECTION_OF[bar]
    if name == "-":
        continue
    half = bar % 2
    phrase = HOOK[name][half]
    lo = 69 if sec != "drop" else 72
    ts = tones(ch, lo)
    for pos, idx, ln in phrase:
        beat = bar * 4 + pos / 4
        if bar == 23 and beat >= bar * 4 + 2:
            continue
        p = ts[min(idx, len(ts) - 1)]
        lead.append(N(beat, ln / 4 - 0.03, p, 0.95))
        if sec in ("drop",) or (sec == "race B" and bar >= 16):
            under = [t for t in tones(ch, p - 12) if t < p]
            harmony.append(N(beat, ln / 4 - 0.03, under[-1], 0.85))  # the chord tone just below

# ---------------------------------------------------------------- mid stabs: saw dyads of the chord (3rd and 5th)
mid_lo, mid_hi = [], []
for bar in range(BARS):
    sec, ch = SECTION_OF[bar], CHORD[bar]
    if sec not in ("race B", "drop", "build", "results"):
        continue
    third = tones(ch, 57)[1]
    fifth = tones(ch, 57)[2]
    hits = (0.75, 1.75, 2.75, 3.25) if sec in ("drop", "results") else (0.75, 2.75) if sec == "race B" else (0.5, 1.5, 2.5, 3.5)
    for h in hits:
        if bar == 23 and h >= 2:
            continue
        mid_lo.append(N(bar * 4 + h, 0.2, third, 0.8))
        mid_hi.append(N(bar * 4 + h, 0.2, fifth, 0.8))

# ---------------------------------------------------------------- the win: a held stab chord on the drop
win = [N(96, 3.9, p, 0.9) for p in tones("Am", 76)[:3]] + [N(124, 3.9, p, 0.9) for p in tones("Am", 76)[:3]]

buses: dict[str, Track] = {
    "kick": Track(name="Kick", instrument="kick_909", gain=1.0, notes=tuple(kick),
                  tone=Tone(brightness=0.9, decay_seconds=0.24, tuning_semitones=-1.5),  # its body lands on A1 (55 Hz)
                  effects=(Filter(mode="highpass", cutoff_hz=38, resonance=0.1), Distortion(drive=9.0, mix=1.0),
                           Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
    "bass": bass_track(bass, name="Rolling bass"),
    "lead": lead_track(lead, name="Hook"),
    "harmony": lead_track(harmony, name="Hook harmony"),
    "mid lo": mid_track(mid_lo, name="Stab 3rd"),
    "mid hi": mid_track(mid_hi, name="Stab 5th"),
    "win 0": stab_track(win[0::3], name="Win stab root"),
    "win 1": stab_track(win[1::3], name="Win stab 3rd"),
    "win 2": stab_track(win[2::3], name="Win stab 5th"),
    # metal_hat rings near C# untuned (measured on Beat Race's stem): -4 puts it on A
    "hats": Track(name="Hats", instrument="metal_hat", gain=1.0, tone=Tone(brightness=0.7, decay_seconds=0.1, tuning_semitones=-4.0), notes=tuple(hats)),
    "clap": Track(name="Clap", instrument="clap", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(clap)),
    # electronic_snare rings near F# untuned: +3 puts it on A
    "roll": Track(name="Snare roll", instrument="electronic_snare", gain=1.0, tone=Tone(brightness=0.8, tuning_semitones=3.0), notes=tuple(roll)),
    "crash": Track(name="Crash", instrument="cymbal", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(crash)),
}
# Levels by stem RMS (dB vs the kick, where each plays): kick loudest, bass forward, the hook over the mids.
TARGET_DB = {"kick": 0.0, "bass": -2.5, "lead": -4.0, "harmony": -9.0, "mid": -9.0, "win": -8.0, "hats": -12.0, "clap": -9.0,
             "roll": -9.0, "crash": -14.0}


def group(name):
    return name.split(" ")[0]


def rms_db(x):
    w = int(0.05 * SR)
    n = len(x) // w
    win_ = np.sqrt((x[: n * w] ** 2).mean(1).reshape(n, w).mean(1))
    act = win_[win_ > win_.max() * 10 ** (-50 / 20)]
    return 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-12)


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def read_wav(path):
    with wave.open(str(path)) as w:
        raw = w.readframes(w.getnframes())
        ch = w.getnchannels()
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64).reshape(-1, ch) / 32768


def band_balance(x, b0, b1):
    seg = x[int(b0 * 4 * SPB * SR): int(b1 * 4 * SPB * SR)].mean(1)
    s = np.abs(np.fft.rfft(seg)) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    e = np.array([s[(f >= lo) & (f < hi)].sum() for lo, hi in ((20, 60), (60, 150), (150, 1000), (1000, 5000))])
    return np.round(100 * e / e.sum()).astype(int).tolist()


def main():
    pitched = bass + lead + harmony + mid_lo + mid_hi + win
    for n in pitched:
        ch = CHORD[int(n.start // 4)]
        pc = n.pitch % 12
        pickup = n in bass and pc == (CH[ch][0] + 1) % 12
        if pc not in CH[ch] and not pickup:
            raise SystemExit(f"note {n.pitch} at beat {n.start} not in {ch}")
        if n.start + n.duration > chord_end(n.start) + 1e-6:
            raise SystemExit(f"note {n.pitch} at beat {n.start} rings into the next chord")
    _, raw = render_buses(buses, BPM, BEATS, seed=11, sample_rate=SR)
    n = max(len(v) for v in raw.values())
    stems = {}
    for k, v in raw.items():
        stems[group(k)] = stems.get(group(k), 0) + np.pad(v, ((0, n - len(v)), (0, 0)))
    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] *= 10 ** ((TARGET_DB[k] - (level[k] - level["kick"])) / 20)
    mix = sum(stems.values())
    scale = 0.5 / np.abs(mix).max()
    mix *= scale
    wav = PUBLIC / "track.wav"
    write_wav(wav, mix)
    loop = finish_loop(wav, BEATS * SPB)
    for name, x in stems.items():
        write_wav(OUT / "stems" / f"{name}.wav", x * scale)
    final = {k: round(rms_db(v * scale) - rms_db(stems["kick"] * scale), 1) for k, v in stems.items()}
    track = read_wav(wav)
    plan = [{"section": name, "bars": f"{b0 + 1}-{b0 + nb}", "chords": cs, "hook": HOOK_OF_BAR[b0:b0 + nb],
             "balance_20_60_150_1k_5k": band_balance(track, b0, b0 + nb)} for name, b0, nb, cs in SECTIONS]

    def block(b0):
        sel = lambda ns: tuple(sorted((round(x.start - b0 * 4, 3), x.pitch) for x in ns if b0 * 4 <= x.start < b0 * 4 + 16))  # noqa: E731
        return sel(lead), sel(bass)
    same = [f"bars {b + 1}-{b + 4} = {b + 5}-{b + 8}" for b in range(0, BARS - 7, 4) if block(b) == block(b + 4)]
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"bpm": BPM, "bars": BARS, "seconds": BEATS * SPB, "loop": loop, "plan": plan, "stem_rms_db_vs_kick": final,
              "identical_neighbour_blocks": same, "notes_per_bus": {k: len(t.notes) for k, t in buses.items()},
              "sync": "free race: not synced to contacts (owner, 2026-12-11); drop on the winner's downbeat (bar 25); no loop"}
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")
    for p in plan:
        print(f"{p['section']:7s} bars {p['bars']:5s} {' '.join(p['chords']):24s} balance {p['balance_20_60_150_1k_5k']}  {' '.join(p['hook'])}")
    print("stem RMS vs kick (dB):", final)
    print("identical neighbouring 4-bar blocks:", same or "none")
    print("loop:", loop)


if __name__ == "__main__":
    main()
