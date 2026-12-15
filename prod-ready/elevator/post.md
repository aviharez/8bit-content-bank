# What Stops a Falling Lift? (E12): approved 2026-12-15

Series: How Things Work · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules (`docs/creative-direction.md`, `docs/quality-gates.md`). Plan and bar-by-bar event sheet: `docs/plans/elevator.md`.

History:
- The owner picked it as idea 2 of 5 ("1 lalu 2").
- Idea 1, the seatbelt, was built and rejected ("Kurang menggambarkan cara kerjanya"), then dropped.
- The owner saw the elevator sketch (five stills and 12 bars of music) and gave the go-ahead ("Lanjut").
- The owner approved the finished video on 2026-12-15 ("Ini oke. Approved").

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?**
  - A glass lift rides down a lit tower at night, with a passenger inside, under `WHAT STOPS IT?`.
  - In bar 2 (0:01.9) its 4 cables snap one per 16th: `CABLES 0/4`. It drops, and the `FALL SPEED` meter shoots past `TOO FAST`.
  - It freezes and the tape rewinds (`<<`).
- **Why stay?** The fall is replayed in `SLOW-MO`, x-ray, one numbered step a bar, with arrows on the moving part:
  1. `TOO FAST: WEIGHTS SWING OUT`: the governor wheel at the top spins and its two yellow weights fly out.
  2. `THEY TRIP THE JAW: RED ROPE GRABBED`: the jaw shuts on the red-and-white rope (CLACK).
  3. `ROPE STOPS, CAR FALLS: WEDGES PULLED UP`: the red lever on the car ticks up.
  4. `WEDGES SQUEEZE THE RAILS: STOP`: sparks, and the car stops.

  Then the chain lights up 1-2-3-4, top to bottom. Will it work at full speed?
- **What happens at the payoff?**
  - **Build:** the lift rides back up to the top floor. Strands ping off the cables, the snare rolls, the kick drops out, and the cables SNAP.
  - **Drop (bar 13, 0:22.4):**
    - The lift falls and the governor trips (CLACK).
    - The lever yanks up in three ticks, and the wedges bite in a shower of sparks.
    - The car stops with the passenger safe: `IT HELD!`, letter by letter. The wedges cool, glowing.
  - **Into the loop:** the tape rewinds, the lift rises back to the top floor, and the 4 cables rejoin one per beat into the first frame.
- **Which part is which sound?**
  - **Kick** (hard 909, tuned to D2) = the car's lamp and the landing lamps pulsing. It is half time in the slow-mo, cut before each snap, and gets an extra push on beat 4 in the drop.
  - **Acid bass** = the FALL SPEED meter's light. Its filter opens with the meter: the faster the fall, the brighter.
  - **Lead** = every rope stripe passing the governor's jaw: the car moves one stripe per note, so the hook speeds up as the lift falls. It also plays the lever ticks, the sparks, the strands, the `IT HELD!` letters, the cooling wedges and the rewind.
  - **Chord stabs** = the cables snapping, the trip, the bite, the stop, the cables rejoining.
  - **CLACK + clap** = each catch: the weights on the stop, the jaw shutting, the wedges jamming, the trip, the stop.
  - **Hats** = the warning lamps at the top. **Mids** = the tower's windows. **Snare roll** = the strands.
- **Would you replay it?** NOT VERIFIED: the owner needs to watch and listen.

## Files

| File | Use | Spec |
|---|---|---|
| `elevator.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 37.3 s (20 bars at 128.57 BPM), H.264 + AAC, -13.4 LUFS (phone loudness -15.5 above 200 Hz), peak -2.8 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The drop, wide: the lift falling, 0/4 cables, the meter past TOO FAST; `ALL 4 CABLES SNAP / WHAT STOPS IT?` |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The lift and the headline inside |

**What's staged:**
- All 4 cables snapping at once almost never happens. Each cable alone can hold the car.
- The safety chain shown is the classic one (overspeed governor, rope, safety gear with wedges on the rails). It is simplified and drawn for clarity.
- Every step is timed to the beat.
- The post says "Animated to the music."

## Music

Hard techno, **128.57 BPM** (14 frames a beat), **D Aeolian**, 20 bars, clipped-sine lead. Acid feel: a hard 909 tuned to D, a rolling acid 16th line whose filter follows the fall speed, metal hats on the 8ths.

| Bars | Section | Chords | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|
| 1-2 | hook (ride, snap, fall, rewind) | Dm Bb | 5 / 54 / 35 / 7 |
| 3-6 | slow-mo steps 1-4 (half-time kick and bass) | Dm Gm Bb Dm | 2 / 50 / 34 / 14 |
| 7-8 | recap (the chain lights 1-2-3-4) | Gm Bb | 3 / 33 / 53 / 11 |
| 9-12 | build (ride up, strands, snare, kick out, SNAP) | Dm Bb Gm Bb | 5 / 44 / 40 / 11 |
| 13-16 | drop (fall, trip, bite, IT HELD!) | Dm Bb Gm Dm | 2 / 46 / 36 / 16 |
| 17-20 | turn (rewind, cables rejoin) | Bb Gm Bb Gm | 4 / 48 / 35 / 13 |

**Contrast vs the last three:**

| Video | Tempo | Key | Kick | Groove |
|---|---|---|---|---|
| Vending machine | 150 | G Aeolian | swoop, held onto G2 | industrial: off-beat rumble, metal hats |
| Luggage lock | 138.46 | F Phrygian | short punchy 909 + separate sub | driving straight 16ths |
| Color Maze | 163.64 | A Phrygian | 909 | fast rolling 16th bass |
| **This one** | **128.57** | **D Aeolian** | **hard 909 tuned to D2, half time in the slow-mo** | **acid: the filter opens with the fall speed** |

**Measured checks:**
- `check_loop.py`: PASS. Audio seam 0.0 × p99 step, level +0.8 dB. Video seam ratio 1.48 (seam diff 1.54, under the 2.0 floor).
- `check_sync.py`: PASS, encode offset 0 ms. Every part is within about one frame:
  - bass and chord max 37 ms (1.11 frames); lead max 36 ms; roll 34 ms; mid 29 ms. These are the 16th notes, which fall on half frames at 14 frames a beat.
  - kick max 6 ms; hats, clack and clap within 3 ms.
- Composer:
  - Every pitched note is a chord tone, clipped at each chord change.
  - No identical neighbouring 4-bar blocks of hook and bass.
  - Every event is on the 16th grid.
- Per-stem chroma: every pitched stem (lead, bass, chord, clack, mid) peaks on D, F, A, Bb or G. The full-mix key estimate reads "A# minor", from the noise hats and snare plus the kick's pitch glide.
- Bass in isolation renders D2 = 73.5 Hz, Bb1 = 58.3 Hz and G2 = 98.0 Hz, on the chord roots.
- The 909 body glides from about D#2 to D2 over its first 200 ms. It is tuned +5.4 semitones so it centres on D2. Untuned, it sat near A1 to C#2 and put 12-30 % of the energy under 60 Hz.
- Stems vs kick: bass -3 (+3 dB forward), lead -3, clack -6, chord -8, roll -10, mid -11, clap -11, hats -12 dB.
- **60-150 Hz runs at 44-54 %** in the main sections, against the 29 % target, because the kick and bass are set forward. That is in line with Vending (49-65 %) and Luggage Lock (42-72 %). Left for the owner to judge by ear.
- **The agent has not listened to the audio.**

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Sketch seen by the owner ("Lanjut"); a contact sheet of every 2nd beat of the render was checked; the owner still needs to watch it |
| Event design | PASS | 20-bar event sheet in the plan; 694 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | `check_sync` PASS; nobody has yet stepped through it frame by frame with sound |
| Determinism | PASS | No randomness; frame-pure renderer reading the per-frame state from the timeline |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 6 sections; the hook follows the rope (faster as it falls), half time in the slow-mo, the kick drops out before the snap, the drop adds the extra kick and off-beat mids |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | Chord-tone and clip checks in the composer; kick tuned to D |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | -15.5 phone LUFS, max gain reduction 4.4 dB; low-mid share high (see above) |
| Visual | PASS (stills) / NOT VERIFIED (playback) | Endesga 32 + dither, HUD within the safe area, step tags above y 500 |
| Loop | PASS | `check_loop.py` PASS; the car, the rope's stripes (whole stripes over the loop), the cables and the HUD all return |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Original tower, lift and music made in code; no brand marks |
| Release | PASS | Owner approved 2026-12-15 |

- Caption linters (`ig-caption/caption.py`, `ig-human/detect.py`) are not installed on this machine, so the captions were checked by hand against the house rules: short, casual, ≤3 hashtags, no sources, the mechanic marked as animated.

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Falling Lift - Square Wave Lab`.

**Caption:**

```
What actually stops a lift if every cable snaps? 🛗 A spinning wheel at the top, a red rope and two wedges. Watch it in slow-mo, then for real. Animated to the music.

#pixelart #techno #howitworks
```

## Facebook

**Caption** (about 130 characters, 3 hashtags):

```
If every cable snaps, what stops the lift? 🛗 Slow-mo first, then for real. Animated to the music.

#pixelart #techno #howitworks
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Falling Lift - Square Wave Lab`.

**Caption:**

```
POV: all 4 cables snap 😳 wait for the slow-mo 👀 Animated to the music.

#pixelart #techno #howitworks
```

## YouTube Shorts

**Title** (30 characters):

```
What Stops a Falling Elevator?
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner approval
- [ ] Listen to the whole track on a phone speaker (kick/bass forward; check that the hook stays audible over the acid bass)
- [ ] Step through 4 bars of each section with the sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Would you still take the lift? 👇`
