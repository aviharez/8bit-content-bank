"""How a Sewing Machine Ties a Knot: soundtrack composed with Audio as Code from public/sewing-machine/timeline.json.

Hard techno, acid-sync flavour: 150 BPM (12 frames/beat, 16th = exact 3 frames), D Aeolian, 20 bars (32.0 s).
Contrast vs last three releases:
  - Inside Your Engine (138.46 BPM, G Phrygian, driven kick_909 rumble, clipped-sine riser)
  - Crack the Code     (163.64 BPM, B Phrygian dom, punchy kick + sub, clipped-sine digit arp)
  - Red vs Blue        (128.57 BPM, A Phrygian, hard kick_909 D2, clipped-sine call/answer)
Here: 150 BPM, D Aeolian, swoop kick (D2/C2 chord tones), rolling 16th acid_bass (cutoff opens with SPM),
clipped-sine melody + clipped-sine harmony, 3-voice stab triads, 16th metal_hat + off-beat open_hat, held mid-saw pad.

Every note is driven directly by public/sewing-machine/timeline.json:
  - kick (swoop, D2/C2): needle plunge & slow-mo stitch phases
  - bass (acid_bass, 16ths on steps 1,2,3 of each beat): 8-tooth rotary drive gear
  - lead (clipped sine) + harm (clipped sine): cyan upper thread loop pulse racing 360 deg around floating bobbin
  - clap: take-up lever snap / knot lock on beats 2 & 4
  - stab (3 buses): completed stitch lock flash & neon embroidery ignition
  - hats (metal_hat): feed dogs stepping cloth; openhat (open_hat): rotary hook glint on off-beats
  - snare (electronic_snare): tension disc sparks rolling into the 1,200 SPM drop
  - pad (mid saws, 3 buses): motor housing thermal glow

Run from repo root:  uv run --locked python music/sewing-machine/compose.py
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
from target_sound import lead_track, mid_track, render_buses, stab_track  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE / "output"
PUBLIC = ROOT / "public" / "sewing-machine"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS = tl["bpm"], tl["bars"]
BEATS = BARS * 4
SPB = 60.0 / BPM
CHORDS = {k: tuple(v["tones"]) for k, v in tl["chords"].items()}
ROOTS = {k: v["root"] for k, v in tl["chords"].items()}
PROG = tl["chordOfBar"]
EV = tl["events"]


def chord_at(beat: float) -> str:
    return PROG[int(beat // 4) % BARS]


def chord_end(beat: float) -> float:
    return (int(beat // 4) + 1) * 4.0


def place(pc: int, lo: int) -> int:
    return lo + (pc - lo) % 12


def tone_above(chord: str, idx: int, lo: int) -> int:
    pcs = CHORDS[chord]
    pool = [p for p in range(lo, lo + 60) if p % 12 in pcs]
    return pool[idx]


def note(beat: float, length: float, pitch: int, vel: float, *, clip: bool = True, pre: float = 0.0, art: str | None = None) -> Note:
    if clip:
        length = min(length, chord_end(beat) - beat - 0.015)
    start = max(0.0, beat - pre)
    kwargs = {"articulation": art} if art else {}
    return Note(
        pitch=int(pitch),
        start=round(float(start), 6),
        duration=round(float(max(0.04, length)), 6),
        velocity=round(float(min(1.0, max(0.05, vel))), 4),
        **kwargs,
    )


def of(inst: str) -> list[dict]:
    return [e for e in EV if e["instrument"] == inst]


# Pre-roll for slower-attack saw pads and multi-burst handclap so heard attack lands on the exact frame
PRE_PAD = 0.038 * BPM / 60.0
PRE_LEAD = 0.008 * BPM / 60.0
PRE_CLAP = 0.018 * BPM / 60.0

# 1. SWOOP KICK: chord tone in [36, 38] -> D2 (38, 73.4 Hz) for Dm/Bb/Gm, C2 (36, 65.4 Hz) for C/F/Am
KICK_PITCH = {"Dm": 38, "Bb": 38, "Gm": 38, "C": 36, "F": 36, "Am": 36}
kick_ev = of("kick")
kick_by_pitch: dict[int, list[tuple[float, float, float]]] = {}
for i, e in enumerate(kick_ev):
    p = KICK_PITCH[chord_at(e["beat"])]
    nxt = kick_ev[i + 1]["beat"] if i + 1 < len(kick_ev) else BEATS
    # Keep each swoop punchy & clipped at bar change so it never rings out of chord
    dur = min(nxt - e["beat"] - 0.02, chord_end(e["beat"]) - e["beat"] - 0.02, 0.96)
    kick_by_pitch.setdefault(p, []).append((e["beat"], e["velocity"], max(0.2, dur)))

# 2. ACID BASS: one bus per section so filter cutoff opens progressively with SPM
BASS_CUTOFF = {"slow": 520.0, "double": 820.0, "fast": 1200.0, "climb": 1750.0, "drop": 2550.0, "turn": 620.0}
bass_by_sec: dict[str, list[Note]] = {k: [] for k in BASS_CUTOFF}
for e in of("bass"):
    ch = chord_at(e["beat"])
    root = place(ROOTS[ch], 29)  # F1(29)..E2(40): punchy on phone speakers, no sub mud
    tones = CHORDS[ch]
    fifth = place(tones[2], root)
    t_idx = e.get("tone", 0)
    pitch = root if t_idx == 0 else (root + 12 if t_idx == 1 else fifth)
    art = "accented" if e.get("accent") else None
    bass_by_sec[e["section"]].append(note(e["beat"], e["durationBeats"], pitch, e["velocity"], art=art))

# 3. CLIPPED-SINE LEAD + HARMONY (clipped sine an octave/chord-tone under, filling the 150-1k Hz body!)
lead_notes: list[Note] = []
harm_notes: list[Note] = []
for e in of("lead"):
    ch = chord_at(e["beat"])
    idx = max(1, e["tone"] - 2)
    # slow/turn sit an octave up (D4+) so the hook carries on a phone speaker over the kick and acid bass
    p_lead = tone_above(ch, idx, 62 if e["section"] in ("slow", "turn") else 50)  # D3 upward -> melody sits cleanly in A3..C6 (MIDI 57..84)
    lead_notes.append(note(e["beat"], e["durationBeats"], p_lead, e["velocity"], pre=PRE_LEAD))
    p_harm = tone_above(ch, max(0, idx - 3), 50)  # an octave lower in chord tones (D3..C5)
    h_vel = e["velocity"] * (0.65 if e["section"] in ("slow", "turn") else 0.90)
    harm_notes.append(note(e["beat"], e["durationBeats"], p_harm, h_vel))

# 4. STAB TRIADS (one clipped bus per voice, no intermodulation! Sits in A3..A4 with strong 150-1k Hz body)
stab_v: dict[int, list[Note]] = {i: [] for i in range(3)}
for e in of("stab"):
    ch = chord_at(e["beat"])
    for v in range(3):
        p = tone_above(ch, v, 57)  # A3 upward
        stab_v[v].append(note(e["beat"], e["durationBeats"], p, e["velocity"]))

# 5. HELD PAD TRIADS (mid saws, one bus per voice, A2..A3 + rich 200-1k Hz saw harmonics)
pad_v: dict[int, list[Note]] = {i: [] for i in range(3)}
for e in of("pad"):
    ch = chord_at(e["beat"])
    for v in range(3):
        p = tone_above(ch, v, 45)  # A2 upward
        pad_v[v].append(note(e["beat"], e["durationBeats"], p, e["velocity"], pre=PRE_PAD))

# 6. DRUMS
claps = [note(e["beat"], 0.25, 39, e["velocity"], clip=False, pre=PRE_CLAP) for e in of("clap")]
hats = [note(e["beat"], 0.08, 42, e["velocity"], clip=False) for e in of("hats")]
openhats = [note(e["beat"], 0.22, 46, e["velocity"], clip=False) for e in of("openhat")]
snares = [note(e["beat"], 0.16, 38, e["velocity"], clip=False) for e in of("snare")]

acid_common = dict(brightness=0.82, resonance=0.58, filter_env_octaves=2.1, filter_decay_seconds=0.11)

buses: dict[str, Track] = {
    **{f"kick {p}": swoop_track(hits, name=f"Needle {p}", pitch=p, drive=20.0) for p, hits in sorted(kick_by_pitch.items())},
    **{
        f"bass {sec}": Track(
            name=f"Gear {sec}",
            instrument="acid_bass",
            gain=1.0,
            notes=tuple(ns),
            release_seconds=0.02,
            tone=Tone(cutoff_hz=BASS_CUTOFF[sec], **acid_common),
            effects=(Distortion(drive=3.5, mix=1.0), Filter(mode="highpass", cutoff_hz=35, resonance=0.1)),
        )
        for sec, ns in bass_by_sec.items()
        if ns
    },
    "lead": lead_track(lead_notes, name="Thread Lead"),
    "harm": lead_track(harm_notes, name="Thread Harm"),
    **{f"stab {v}": stab_track(stab_v[v], name=f"Stitch {v}") for v in range(3)},
    **{f"pad {v}": mid_track(pad_v[v], name=f"Motor {v}") for v in range(3)},
    "clap": Track(name="TakeUp", instrument="clap", gain=1.0, tone=Tone(brightness=0.55, decay_seconds=0.26), notes=tuple(claps)),
    "hats": Track(name="FeedDog", instrument="metal_hat", gain=1.0, tone=Tone(brightness=0.65, decay_seconds=0.1, tuning_semitones=0.0), notes=tuple(hats)),
    "openhat": Track(name="HookGlint", instrument="open_hat", gain=1.0, tone=Tone(brightness=0.62, decay_seconds=0.15, tuning_semitones=0.0), notes=tuple(openhats)),
    "snare": Track(name="TensionRoll", instrument="electronic_snare", gain=1.0, tone=Tone(brightness=0.62, decay_seconds=0.18), notes=tuple(snares)),
}

# Mix targets in dB relative to kick (kick & bass +3 dB forward per CLAUDE.md; rich 150-1k Hz midrange + audible hook)
BOOST = 3.0
TARGET_DB = {
    "kick": 0.0,
    "bass": -8.5 + BOOST,
    "lead": -4.0,
    "harm": -6.5,
    "stab": -4.5,
    "pad": -6.0,
    "clap": -7.0,
    "hats": -10.5,
    "openhat": -9.0,
    "snare": -8.0,
}


def rms_db(x: np.ndarray) -> float:
    w = int(0.05 * SR)
    n = len(x) // w
    win = np.sqrt((x[: n * w] ** 2).mean(1).reshape(n, w).mean(1))
    act = win[win > win.max() * 10 ** (-50 / 20)]
    return float(20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-12))


def write_wav(path: Path, x: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def band_balance(x: np.ndarray, b0: int, b1: int) -> list[int]:
    seg = x[int(b0 * 4 * SPB * SR): int(b1 * 4 * SPB * SR)].mean(1)
    s = np.abs(np.fft.rfft(seg)) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    e = np.array([s[(f >= lo) & (f < hi)].sum() for lo, hi in ((20, 60), (60, 150), (150, 1000), (1000, 5000))])
    return np.round(100 * e / max(e.sum(), 1e-12)).astype(int).tolist()


def check_harmony() -> int:
    groups = [
        (lead_notes, PRE_LEAD),
        (harm_notes, 0.0),
        ([n for ns in bass_by_sec.values() for n in ns], 0.0),
        ([n for ns in stab_v.values() for n in ns], 0.0),
        ([n for ns in pad_v.values() for n in ns], PRE_PAD),
    ]
    total = 0
    for notes, pre in groups:
        for n in notes:
            g = round(n.start + pre, 4) if n.start > 0 else 0.0
            ch = chord_at(g)
            if n.pitch % 12 not in CHORDS[ch]:
                raise SystemExit(f"Out of chord: pitch {n.pitch} at beat {n.start} not in {ch}")
            if n.start + n.duration > chord_end(g) + 1e-5:
                raise SystemExit(f"Overhang: pitch {n.pitch} at {n.start}+{n.duration} crosses {chord_end(g)}")
            total += 1
    return total


def main() -> None:
    n_pitched = check_harmony()
    _, raw = render_buses(buses, BPM, BEATS, seed=tl["seed"], sample_rate=SR)
    n = max(len(v) for v in raw.values())
    stems: dict[str, np.ndarray] = {}
    for k, v in raw.items():
        g = k.split(" ")[0]
        padded = np.pad(v, ((0, n - len(v)), (0, 0)))
        stems[g] = stems[g] + padded if g in stems else padded

    level = {k: rms_db(v) for k, v in stems.items()}
    for k in stems:
        stems[k] *= 10 ** ((TARGET_DB[k] - (level[k] - level["kick"])) / 20)

    mix = sum(stems.values())
    scale = 0.5 / float(np.abs(mix).max())
    mix *= scale

    wav = PUBLIC / "track.wav"
    write_wav(wav, mix)
    loop = finish_loop(wav, BEATS * SPB)

    for k, v in stems.items():
        write_wav(OUT / "stems" / f"{k}.wav", v * scale)

    final = {k: round(rms_db(v * scale) - rms_db(stems["kick"] * scale), 1) for k, v in stems.items()}
    plan = [
        {
            "section": s["id"],
            "bars": f"{s['fromBar'] + 1}-{s['toBar']}",
            "chords": PROG[s["fromBar"]:s["toBar"]],
            "what": s["what"],
            "balance_20_60_150_1k_5k": band_balance(mix, s["fromBar"], s["toBar"]),
        }
        for s in tl["sections"]
    ]
    mapping = {inst: len(of(inst)) for inst in sorted({e["instrument"] for e in EV})}
    report = {
        "loop": loop,
        "plan": plan,
        "stem_db_vs_kick": final,
        "harmony": {"pitched_notes": n_pitched, "all_chord_tones": True, "clipped_at_chord_changes": True},
        "sync": {"events": len(EV), "events_by_instrument": mapping},
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")

    for p in plan:
        print(f"{p['section']:6s} bars {p['bars']:5s} {' '.join(p['chords']):14s} balance {p['balance_20_60_150_1k_5k']} | {p['what']}")
    for bar in range(BARS):
        pitches = [x.pitch for x in lead_notes if bar * 4 <= (x.start + PRE_LEAD) < bar * 4 + 4]
        print(f"bar {bar + 1:2d} {PROG[bar]:3s} lead {pitches}")
    print("stem dB vs kick:", final)
    print("events:", mapping)
    print("loop:", loop)


if __name__ == "__main__":
    main()
