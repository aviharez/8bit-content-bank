# Red vs Blue: Top Battle (v2): approved 2026-12-11

Series: Beat Wars · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules (`docs/creative-direction.md`, `docs/quality-gates.md`). Plan: `docs/plans/top-battle.md`.

v1 (44.8 s) was rejected on 2026-12-10: nobody was told what each side is good at, and the tops clashed on one axis on every beat like a metronome. In v2, each side shows its strength first, and the motion is the sketch the owner approved on 2026-12-11.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A red spinning top in a steel dish on a wooden table, with a card saying `RED = ATTACK / DASH: HITS HARD`. On beat 4 it charges with a flame trail and smashes a wooden block out of the dish. Then a blue top drops in (`BLUE = DEFENSE / SHIELD: BLOCKS HITS`), and a block slides into it and bounces off its glowing shield. Title: `RED vs BLUE / LAST ONE SPINNING WINS`.
- **Why stay?** The two tops fight on curving paths. They clash from different angles and ricochet off the dish wall, and two spin meters drop. In bar 5, Red's DASH bounces off the shield (`SHIELD BLOCKS!`). Can attack beat defense?
- **What happens at the payoff?** In bar 7 (`0:11.2`), Red's DASH breaks the shield (`SHIELD BROKEN!`, steel shards fly). Blue skids into the wall and wobbles wider, its rim tapping the floor on every beat. It tips over, rolls a circle on its side and stops. Blue's meter reads `OUT`, the HUD says `RED WINS!`, and Red spins upright with a glowing ring. In bars 11-12 Blue is lifted out, Red glides back, and a block drops in, so the next round starts at frame 0.
- **Which part is which sound?**
  - **Kick** (hard 909 on C2) = the 16 rim lamps flashing on every beat. Blue and the blocks land on beats.
  - **Bass** (clipped sine, off-beats) = the two floor rings pulsing in turn.
  - **Lead** (clipped sine) = Red's waist band flashing; **stab** (the same synth an octave up) = Blue's. Red calls and Blue answers, and Blue fades out as it falls. From bar 9, Red's victory hook gets a second voice.
  - **Clap + saw dyad** = the tops clashing (sparks). **Metal hat** = a top hitting the dish wall.
  - **Dash stab + clap** = Red's DASH. **Snare** = the shield blocking or shattering. **Tuned snare taps** = Blue's rim hitting the floor.
  - **Held glow** = Red's victory ring.
- **Would you replay it?** NOT VERIFIED: needs the owner to watch and listen.

## Files

| File | Use | Spec |
|---|---|---|
| `top-battle.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 22.4 s (12 bars at 128.57 BPM), H.264 + AAC, -13.2 LUFS (phone loudness -15.6 above 200 Hz), peak -2.4 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | Bar 5: Red's DASH bouncing off Blue's shield (`SHIELD BLOCKS!`), plus a cover-only headline `RED vs BLUE / WHO SPINS LONGER?`; no result shown |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | Headline, meters, callout and both tops inside |

**What's staged:** everything. The paths, hits, wobble and meter steps are authored on the beat grid; this is not a physics simulation of real tops. The post says "Animated to the music."

## Music

Hard techno, **128.57 BPM** (14 frames a beat), **C Aeolian**, 12 bars. It uses the clipped-sine family with a hard `kick_909` tuned to C2, a bouncy off-beat bass and a call-and-answer hook.

| Bars | Section | Chords | Hook | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|---|
| 1-2 | intro | Cm Fm | A (Red alone) · A answer (Blue alone) | 1 / 59 / 28 / 12 |
| 3-6 | fight | Cm Ab Fm Gm | A · A' · B (shield holds) · B' | 1 / 54 / 33 / 11 |
| 7-8 | knockout | Cm Ab | C (Red's run) · C' (Blue fading) | 1 / 60 / 32 / 6 |
| 9-10 | win | Cm Ab | W (Red wins) · W' | 1 / 42 / 49 / 8 |
| 11-12 | reset | Fm Gm | W'' · turn | 0 / 42 / 49 / 8 |

**Contrast vs the last three:**
- Claw Duel: 150 BPM, F# minor.
- Sewing Machine: 150 BPM, D Aeolian, swoop kick, rolling acid 16ths.
- Four-stroke: 138.46 BPM, G Phrygian, driven 909 rumble.
- This one differs from each on tempo, key and groove.

**Measured checks:**
- `check_sync.py`: PASS. Kick 1 ms, lead/stab p95 about 20 ms, every part under one frame.
- `check_loop.py`: PASS (audio seam and video seam).
- Composer: every pitched note is a chord tone, clipped at each chord change. No two neighbouring 4-bar blocks of hook and bass are the same.
- `analyze_audio.py`: estimates the key as F# major. That is the detector's known bias from the kick. A per-stem FFT puts the bass, lead, stab, dash, glow and sparks on Cm / Fm / Ab / Gm chord tones, and the tuned snares on F (shield) and G / Ab (rim taps).
- Stems vs kick: bass -4.0, red -3.5, red2 -8.0, blue -5.0, spark -7.0, glow -9.0, dash -5.0, clap -6.0, hats -8.0, gate -4.0, roll -6.0 dB.
- **60-150 Hz runs at 42-60 %** against the 29 % target, and 1-5 kHz at 6-12 % against 21 %. This is because the kick and bass are set forward (the owner's preference). Left for the owner to judge by ear.
- **The audio has not been listened to by the agent.**

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Motion sketch approved; full-render key frames checked; needs the owner to watch |
| Event design | PASS | 12-bar event sheet in the plan; 279 events, each tied to a visible part |
| Clock | PASS | `check_sync.py` PASS; frame-by-frame with sound by a person NOT VERIFIED |
| Determinism | PASS | No randomness; frame-pure renderer reading the per-frame state from the timeline |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 5 sections; chords, hook or bass change at each; at least kick, bass and hook at all times |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | Chord-tone and clip checks in sim and composer; per-stem pitch check |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | -15.6 phone LUFS, max GR 5.5 dB; low-mid share high (see above) |
| Visual | PASS (stills) / NOT VERIFIED (playback) | Endesga 32 + dither, HUD within the safe area, watermark at y=606 |
| Loop | PASS | `check_loop.py` PASS; Red's start position, camera, HUD card and block 1 all return by the last frame |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Original tops, arena and music made in code |
| Release | PASS | Owner approved 2026-12-11 |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Top Battle - Square Wave Lab`.

**Caption** (lint with `ig-caption` / `ig-human` if available):

```
Red or Blue: who's still spinning at the end? 🌀 Pick a side before the drop.

Red hits hard, Blue blocks. Two tops, one dish. Animated to the music.

#pixelart #techno #spinningtop
```

## Facebook

**Caption** (140 characters, 3 hashtags):

```
Red hits hard, Blue blocks everything 🌀 Who's still spinning at the end? Pick a side. Animated to the music.

#pixelart #techno #spinningtop
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Top Battle - Square Wave Lab`.

**Caption:**

```
Red vs Blue spinning top battle 🌀 who's still spinning at the end? Pick a side 👇 Animated to the music.

#pixelart #techno #spinningtop
```

## YouTube Shorts

**Title** (31 characters):

```
Red vs Blue: Spinning Top Battle
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24"); `madeForKids: false`.

---

## Before you post

- [x] Owner approval
- [ ] Listen to the whole track on a phone speaker (kick/bass forward; check the hook stays audible)
- [ ] Step through 4 bars of each section with sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Red's DASH finally broke the shield 🔥 Did you pick the right side?`
