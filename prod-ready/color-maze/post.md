# Color Maze Race: Which Color Wins? (episode 1): approved 2026-12-11

Series: Color Maze Race · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules, with the
series exceptions the owner set on 2026-12-11:
- a pure physics race;
- music not synced to the bounces;
- no loop.

Plan: `docs/plans/color-maze.md`. The idea is adapted from a minimalist 2D square race reel, with our own maze,
balls, 3D look and music.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** Four glowing balls (red, blue, yellow, green) wait behind a gate in the
  corner of a big 3D maze on a table in a neon arcade. The labels read `FIRST TO THE FLAG WINS` and
  `PICK A COLOR!`. The gate drops and they burst out, bouncing in straight lines.
- **Why stay?**
  - Live standings chips change order all the time.
  - A purple flood fills the maze behind them.
  - Green brick walls count down the hits they can take (4, 3, 2, 1), crack, and break open shortcuts.
- **What happens at the payoff?** Green hammers the last brick wall until it breaks, takes the shortcut, jumps from
  4th to 1st, and crosses the line 0.19 s ahead of red as the drop hits (`GREEN WINS! BY 0.19 SEC`). The finishers
  line up on the checkered pad, and a results card lists the places and gaps.
- **Which part is which sound?** None: this series plays a separate hard-techno track, not synced to the hits (the
  owner's choice). Two moments are lined up: the build starts as green hammers the last wall, and the drop lands on
  the frame green crosses.
- **Would you replay it?** NOT VERIFIED: needs the owner's eye and ear.

## Files

| File | Use | Spec |
|---|---|---|
| `color-maze.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 46.9 s (32 bars at 163.64 BPM), H.264 + AAC, -12.9 LUFS (phone loudness -15.5 above 200 Hz), peak -3.7 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | Mid-race: green hits the bottom wall (`2`) while the others run; headline `WHICH COLOR WINS?`; no result shown |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | Headline, walls and balls inside |

**What's simulated:** the race is exact 2D billiard physics (constant speed, angle in = angle out, elastic ball-ball
collisions), seeded (seed 250). It is a simulation, not footage. The posts say "Simulated race".

## Music

Hard techno at **163.64 BPM**, **A Phrygian**, 32 bars:
- hard `kick_909` tuned to A1;
- a rolling 16th bass on A2 with Phrygian half-step pickups;
- a clipped-sine hook with a harmony in the drop;
- saw stabs, hats, clap, a snare-roll build, and a held stab chord at the end.

| Bars | Section | Chords | Hook | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|---|
| 1-4 | start | Am Am Bb Am | A | 19 / 58 / 20 / 2 |
| 5-12 | race A | Am Am Bb Am Am Am Gm Bb | A' · B | 17 / 52 / 26 / 5 |
| 13-20 | race B | Dm Dm Bb Am Dm Dm Gm Am | B · A' | 15 / 38 / 41 / 6 |
| 21-24 | build | Bb Bb C C | rise | 15 / 41 / 23 / 21 |
| 25-28 | drop (green wins) | Am Bb F Gm | D | 11 / 29 / 24 / 36 |
| 29-31 | results | Am F Bb | A' | 16 / 43 / 35 / 6 |
| 32 | end | Am | — | 9 / 54 / 25 / 12 |

**Contrast vs the last three:**
- Top Battle: 128.57 BPM, C Aeolian.
- Claw Duel: 150 BPM, F# minor.
- Sewing: 150 BPM, D Aeolian, swoop kick.
- This one differs on tempo, key and groove: a fast rolling 16th bass.

**Checks:**
- Every pitched note is a chord tone (or the bass's Phrygian pickup), clipped at chord changes.
- No identical neighbouring 4-bar blocks of hook and bass.
- Per-stem pitch check: every stem sits on the chords.
- Stems vs kick: bass -2.5, lead -4, harmony -9, stabs -9, hats -12, clap -9, roll -9 dB. The kick is loudest and the
  bass forward.
- 60-150 Hz runs over the 29 % target, as on the earlier tracks (kick and bass forward).
- **The agent has not listened to the audio.**

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | PASS | Owner approved v2 on 2026-12-11 |
| Event design | PASS | Story of seed 250 in the plan: 839 contacts, 3 wall breaks, the last one decides the win |
| Clock | PASS (series exception) | Not synced to contacts by the owner's choice; the drop lands on the winner's frame (beat 96) |
| Determinism | PASS | Seeded sim; frame-pure renderer reading the timeline |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 7 sections; chords, hook or bass change at each |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | Chord-tone and clip checks in the composer; per-stem pitch check |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | -15.5 phone LUFS, max gain reduction 2.9 dB |
| Visual | PASS (stills) | Endesga 32 + dither, HUD within the safe area, watermark at y=606 |
| Loop | N/A | This series ends on the results (owner, 2026-12-11) |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Own maze, balls, set and music made in code; the race format is the reference's genre |
| Release | PASS | Owner approved 2026-12-11 |

Caption lint: the `ig-caption` / `ig-human` skills are not installed here, so the captions were checked by hand
against the house rules (short, casual, at most 3 hashtags).

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Color Maze Race - Square Wave Lab`.

**Caption** (174 characters):

```
Four balls, one maze, one finish line 🏁 Pick your color before the gate drops 👇 Keep an eye on the green walls.

Simulated race, set to techno.

#pixelart #techno #marblerace
```

## Facebook

**Caption** (149 characters, 3 hashtags):

```
Four balls race through a maze 🏁 Which color crosses the line first? Pick yours before the gate drops. Simulated race.

#pixelart #techno #marblerace
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Color Maze Race - Square Wave Lab`.

**Caption:**

```
Color maze race 🏁 pick your color before the gate drops 👇 simulated race, set to techno

#pixelart #techno #marblerace
```

## YouTube Shorts

**Title** (34 characters):

```
Color Maze Race: Which Color Wins?
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24"); `madeForKids: false`.

---

## Before you post

- [x] Owner approval
- [ ] Listen to the whole track on a phone speaker
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Green broke the last wall and won by 0.19 s 🟢 Did your color make it?`
