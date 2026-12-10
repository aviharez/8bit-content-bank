"""Red vs Blue: Top Battle (v2): soundtrack, composed with Audio as Code from public/top-battle/timeline.json.

Hard techno, 128.57 BPM (14 frames a beat), C Aeolian, 12 bars (22.4 s). The clipped-sine family of the target sound
(target_sound.py) for the hook, bass and stabs, with a hard kick_909 tuned to C. Against the last three (Claw Duel
150 F# minor; Sewing Machine 150 D Aeolian swoop, rolling acid 16ths; Four-stroke 138.46 G Phrygian driven 909
rumble, industrial) it differs on tempo, key and groove: a bouncy off-beat bass under a call-and-answer hook.
Plan: docs/plans/top-battle.md.

Every note comes from a timeline event, and every event is something on screen:
- kick (kick_909 driven, C2): the 16 rim lamps flash on every beat (Blue and the blocks land on beats)
- bass (target bass, chord root, off-beats): the two floor rings pulse in turn
- red (target lead, clipped sine C4-G5; a second voice under it from bar 9) / blue (target stab, an octave up):
  the waist band of the top that plays flashes, sparks at its spike
- clap + spark (a saw dyad of the chord's 3rd and 5th): two tops clashing
- hats (metal_hat on C): a top hitting the dish wall
- dash (saw root in octaves) + clap: Red's DASH hits; gate (electronic_snare): the shield blocks or shatters
- roll (electronic_snare): Blue's rim tapping the floor as it wobbles out
- glow (held saw root in octaves): Red's victory ring

Run from the repo root:  uv run --locked python music/top-battle/compose.py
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
PUBLIC = ROOT / "public" / "top-battle"
SR = 48000

tl = json.loads((PUBLIC / "timeline.json").read_text())
BPM, BARS, FPS, FPB = tl["bpm"], tl["bars"], tl["fps"], tl["framesPerBeat"]
BEATS = BARS * 4
SPB = 60 / BPM
CHORDS = tl["chords"]
CHORD_OF_BAR = tl["chordOfBar"]
EV = tl["events"]


def chord_end(beat: float) -> float:
    bar = int(beat // 4)
    c = CHORD_OF_BAR[bar]
    while bar < BARS and CHORD_OF_BAR[bar] == c:
        bar += 1
    return bar * 4.0


def note(e, length=None, pitch=None, vel=None, clip=True):
    """A note on its event's exact beat (an even 16th grid; the picture draws it on the nearest frame, at most half a
    frame away), clipped at the next chord change so nothing rings into the next chord."""
    start = e["beat"]
    length = e["durationBeats"] if length is None else length
    if clip:
        length = min(length, chord_end(e["beat"]) - start - 0.02)
    return Note(pitch=int(e["pitch"] if pitch is None else pitch), start=round(start, 6),
                duration=round(float(max(0.05, length)), 6), velocity=float(min(1.0, max(0.05, e["velocity"] if vel is None else vel))))


def of(inst: str):
    return [e for e in EV if e["instrument"] == inst]


# ---------------------------------------------------------------- the parts, straight from the events
kick = [note(e, 0.4, pitch=50, clip=False) for e in of("kick")]
bass = [note(e) for e in of("bass")]
red = [note(e) for e in of("red")]
red2 = [note(e) for e in of("red2")]
blue = [note(e) for e in of("blue")]
sparks = sorted(of("spark"), key=lambda e: (e["beat"], e["pitch"]))
spark_lo, spark_hi = [note(e) for e in sparks[0::2]], [note(e) for e in sparks[1::2]]
glow_lo = [note(e) for e in of("glow")]
glow_hi = [note(e, pitch=e["pitch"] + 12) for e in of("glow")]
dash_lo = [note(e) for e in of("dash")]
dash_hi = [note(e, pitch=e["pitch"] + 12) for e in of("dash")]
clap = [note(e, 0.3, pitch=39, clip=False) for e in of("clap")]
hats = [note(e, 0.1, pitch=42, clip=False) for e in of("hats")]
# the electronic_snare rings near F# untuned (measured on Beat Race's stem): tune each hit to a tone of its chord
# (Cm: G +1, Fm: F -1, Ab: Ab +2, Gm: G +1)
SNARE_TUNE = {"Cm": 1.0, "Fm": -1.0, "Ab": 2.0, "Gm": 1.0}
snares = {(k, c): [note(e, 0.2 if k == "gate" else 0.15, pitch=38, clip=False) for e in of(k) if e["chord"] == c]
          for k in ("gate", "roll") for c in SNARE_TUNE}
snares = {k: v for k, v in snares.items() if v}

buses: dict[str, Track] = {
    "kick": Track(name="Rim lamps", instrument="kick_909", gain=1.0, notes=tuple(kick),
                  tone=Tone(brightness=0.9, decay_seconds=0.25, tuning_semitones=3.6),
                  effects=(Filter(mode="highpass", cutoff_hz=40, resonance=0.1), Distortion(drive=9.0, mix=1.0),
                           Filter(mode="lowpass", cutoff_hz=4000, resonance=0.1))),
    "bass": bass_track(bass, name="Floor rings"),
    "red": lead_track(red, name="Red top"),
    "red2 lo": lead_track(red2, name="Red top, second voice"),
    "blue": stab_track(blue, name="Blue top"),
    "spark lo": mid_track(spark_lo, name="Clash sparks 3rd"),
    "spark hi": mid_track(spark_hi, name="Clash sparks 5th"),
    "glow lo": mid_track(glow_lo, name="Victory glow lo"),
    "glow hi": mid_track(glow_hi, name="Victory glow hi"),
    "dash lo": mid_track(dash_lo, name="Dash lo"),
    "dash hi": mid_track(dash_hi, name="Dash hi"),
    "clap": Track(name="Clash clap", instrument="clap", gain=1.0, tone=Tone(brightness=0.6), notes=tuple(clap)),
    # metal_hat rings near C# untuned (measured on Beat Race's stem): -1 puts it on C (walls only fall on Cm, Ab, Fm)
    "hats": Track(name="Wall hits", instrument="metal_hat", gain=1.0, tone=Tone(brightness=0.7, decay_seconds=0.12, tuning_semitones=-1.0),
                  notes=tuple(hats)),
    **{f"{k} {c.lower()}": Track(name=f"{'Shield' if k == 'gate' else 'Rim taps'} on {c}", instrument="electronic_snare", gain=1.0,
                                 tone=Tone(brightness=0.8 if k == "gate" else 0.7, tuning_semitones=SNARE_TUNE[c]), notes=tuple(v))
       for (k, c), v in snares.items()},
}
# Levels by stem RMS (dB vs the kick, where each plays): kick and bass forward, Red's lead over the mids.
TARGET_DB = {"kick": 0.0, "bass": -4.0, "red": -3.5, "red2": -8.0, "blue": -5.0, "spark": -7.0, "glow": -9.0, "hats": -8.0,
             "dash": -5.0, "clap": -6.0, "roll": -6.0, "gate": -4.0}


def group(name: str) -> str:
    return name.split(" ")[0]


def rms_db(x: np.ndarray) -> float:
    """RMS over the parts where the stem is playing (50 ms windows above -50 dB of its peak)."""
    w = int(0.05 * SR)
    n = len(x) // w
    win = np.sqrt((x[: n * w] ** 2).mean(1).reshape(n, w).mean(1))
    act = win[win > win.max() * 10 ** (-50 / 20)]
    return 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-12)


def write_wav(path: Path, x: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def read_wav(path: Path) -> np.ndarray:
    with wave.open(str(path)) as w:
        raw = w.readframes(w.getnframes())
        ch = w.getnchannels()
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64).reshape(-1, ch) / 32768


def band_balance(x: np.ndarray, b0: int, b1: int) -> list[int]:
    seg = x[int(b0 * 4 * SPB * SR): int(b1 * 4 * SPB * SR)].mean(1)
    s = np.abs(np.fft.rfft(seg)) ** 2
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    e = np.array([s[(f >= lo) & (f < hi)].sum() for lo, hi in ((20, 60), (60, 150), (150, 1000), (1000, 5000))])
    return np.round(100 * e / e.sum()).astype(int).tolist()


def main() -> None:
    pitched = red + red2 + blue + bass + spark_lo + spark_hi + glow_lo + glow_hi + dash_lo + dash_hi
    for n in pitched:
        ch = CHORD_OF_BAR[int(n.start // 4)]
        if n.pitch % 12 not in CHORDS[ch]:
            raise SystemExit(f"note {n.pitch} at beat {n.start} not in {ch}")
        if n.start + n.duration > chord_end(n.start) + 1e-6:
            raise SystemExit(f"note {n.pitch} at beat {n.start} rings into the next chord")
    _, raw = render_buses(buses, BPM, BEATS, seed=2, sample_rate=SR)
    n = max(len(v) for v in raw.values())
    stems: dict[str, np.ndarray] = {}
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
    plan = [{"section": s["id"], "bars": f"{s['fromBar'] + 1}-{s['toBar']}", "what": s["what"],
             "chords": CHORD_OF_BAR[s["fromBar"]:s["toBar"]], "hook": tl["hookOfBar"][s["fromBar"]:s["toBar"]],
             "balance_20_60_150_1k_5k": band_balance(track, s["fromBar"], s["toBar"])} for s in tl["sections"]]

    def block(b0):
        sel = lambda ns: tuple(sorted((round(x.start - b0 * 4, 3), x.pitch) for x in ns if b0 * 4 <= x.start < b0 * 4 + 16))  # noqa: E731
        return sel(red + blue), sel(bass)
    same = [f"bars {b + 1}-{b + 4} = {b + 5}-{b + 8}" for b in range(0, BARS - 4, 4) if block(b) == block(b + 4)]
    max_frame_diff = max(abs(x.start * FPB - round(x.start * FPB)) for t in buses.values() for x in t.notes)
    mapping = {inst: len(of(inst)) for inst in sorted({e["instrument"] for e in EV})}
    OUT.mkdir(parents=True, exist_ok=True)
    report = {"bpm": BPM, "bars": BARS, "seconds": BEATS * SPB, "winner": tl["winner"], "ko": tl["ko"],
              "loop": loop, "plan": plan, "stem_rms_db_vs_kick": final, "identical_neighbour_blocks": same,
              "sync": {"events": len(EV), "events_by_instrument": mapping, "max_note_off_frame_grid_frames": max_frame_diff},
              "notes_per_bus": {k: len(t.notes) for k, t in buses.items()}}
    (OUT / "report.json").write_text(json.dumps(report, indent=2, default=str) + "\n")
    for p in plan:
        print(f"{p['section']:11s} bars {p['bars']:5s} {' '.join(p['chords']):12s} balance {p['balance_20_60_150_1k_5k']}  {' | '.join(p['hook'])}")
    print("stem RMS vs kick (dB):", final)
    print("identical neighbouring 4-bar blocks:", same or "none")
    print("sync: max note start off the frame grid (frames):", max_frame_diff, "events:", mapping)
    print("loop:", loop)


if __name__ == "__main__":
    main()
