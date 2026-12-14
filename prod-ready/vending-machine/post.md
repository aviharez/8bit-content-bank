# It's Stuck! How a Vending Machine Checks Your Coin (E11): approved 2026-12-14

Series: How Things Work · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules (`docs/creative-direction.md`, `docs/quality-gates.md`). Plan and bar-by-bar event sheet: `docs/plans/vending-machine.md`.

The owner picked it from five ideas ("Oke coba nomor 1"). The owner saw the sketch (three stills and 12 bars of music) and gave the go-ahead to build ("Oke lanjut"). The owner approved the finished video on 2026-12-14 ("Oke approve").

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?**
  - A red snack machine glows on a night-time subway platform. One green bag hangs tilted over the edge of its spiral: `IT'S STUCK!`.
  - Through a window in the panel, a washer rolls down the coin checker. It jumps onto a magnet and gets wiped off. It lands in the return cup with a CLUNK: `LAST COIN MAGNET X`.
- **Why stay?** You need the machine to take your coin. Bar 2 brings a small coin, which falls through a gap: `SIZE X`. Then the camera goes into the checker. Its three tests light up one per beat: SIZE, MAGNET, WEIGHT, then CASH. One real coin passes all three slowly (`PASS ALL 3 / OR IT COMES BACK`), and the credit reads `1/2`. Then come a small coin, a washer, a light blue token that can't tip the weight cradle, and a steel slug. Each one fails a different test, so will the second real coin get through?
- **What happens at the payoff?**
  - **The last coin and the button:** the last real coin makes the cradle teeter three times and tips it on the snare roll: `CREDIT 2/2`. B3 is pressed and the spiral turns.
  - **The drop (bar 15, 0:22.4):** the stuck bag falls, and ours falls right behind it. Both hit the bin and the flap swings open. Both shoot out onto the platform: `2 FOR 1!`.
  - **Into the loop:** the bags skid out of the shot, and the camera goes back to wide. The spiral turns once more, and the next bag hangs over the edge, stuck again (the first frame).
- **Which part is which sound?**
  - **Kick** (a swoop held on G2) = the SNACKS header and the front light pulsing.
  - **Off-beat rumble bass** = the cyan LED strip on the machine's edge.
  - **Lead** = each coin contact in the checker (higher in the machine = higher note), the parts blinking as they light up, the spiral's clicks, the bags hitting the shelf edges, hopping, tumbling and skidding.
  - **CLUNK + clap** = a coin landing in the return cup. **Ding** = a test lamp turning green.
  - **Pops** = a part lighting up, a coin sticking to the magnet, the cash box taking a coin, the B and 3 keys, the flap, the `2 FOR 1` flashes.
  - **Hats** = the yellow arrows under the coin slot. **Mids** = the cash box glowing. **Snare roll** = the cradle teetering, the spiral jittering.
  - **Chord stabs** = the bags falling, landing, and shooting out.
- **Would you replay it?** NOT VERIFIED: the owner needs to watch and listen.

## Files

| File | Use | Spec |
|---|---|---|
| `vending-machine.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 32.0 s (20 bars at 150 BPM), H.264 + AAC, -12.2 LUFS (phone loudness -15.5 above 200 Hz), peak -4.0 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | Wide shot of the machine, the stuck bag; `IT'S STUCK!` under it |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The machine and the title inside |

**What's staged:**
- The checker is the classic mechanical kind: a size gap, a magnet for steel, and a weight cradle. It is simplified and drawn for clarity.
- Most modern machines check coins electronically.
- Every coin contact is timed to the beat.
- The post says "Animated to the music."

## Music

Hard techno, **150 BPM** (12 frames a beat), **G Aeolian**, 20 bars, clipped-sine family. Industrial feel: a swoop kick held onto G2 (a tone of every chord), an off-beat rumble bass, metal hats on the 16ths.

| Bars | Section | Chords | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|
| 1-2 | hook (washer, small coin) | Gm Eb | 4 / 56 / 21 / 19 |
| 3-4 | inside (parts light up, washer again) | Gm Cm | 4 / 56 / 20 / 20 |
| 5-6 | rule (one real coin, half-time bass) | Gm Eb | 0 / 49 / 26 / 25 |
| 7-10 | fakes (one a bar) | Gm Eb Cm Eb | 2 / 57 / 23 / 18 |
| 11-14 | build (last coin, B3, spiral, snare) | Cm Eb Gm Cm | 2 / 65 / 21 / 11 |
| 15-18 | drop (fall, bin, out, 2 FOR 1) | Gm Eb Cm Gm | 4 / 55 / 29 / 13 |
| 19-20 | turn (skid out, next bag stuck) | Eb Cm | 0 / 64 / 29 / 7 |

**Contrast vs the last three:**

| Video | Tempo | Key | Kick | Groove |
|---|---|---|---|---|
| Top Battle | 128.57 | C Aeolian | hard 909 | bouncy off-beat |
| Color Maze | 163.64 | A Phrygian | 909 | fast rolling 16th bass |
| Luggage lock | 138.46 | F Phrygian | short punchy 909 + separate sub | driving straight 16ths |
| **This one** | **150** | **G Aeolian** | **swoop, held onto G2** | **industrial: off-beat rumble, metal hats** |

**Measured checks:**
- `check_loop.py`: PASS (audio seam 0.01 × p99 step, level -0.4 dB; video seam ratio 3.6, seam diff 1.23 under the 2.0 floor).
- `check_sync.py`: PASS. Encode offset 0 ms. Every part is within one frame: bass max 30 ms (0.90 frames), mid max 28 ms, kick 13 ms, lead max 12 ms, the rest within 3 ms.
- Composer:
  - Every pitched note is a chord tone, clipped at each chord change.
  - No identical neighbouring 4-bar blocks of hook and bass.
  - All events sit on the 16th grid (max off 0).
- `analyze_audio.py`: every band reads 75 BPM (half time of 150, the same in all bands).
  - The key estimate reads "F# major", but per-stem chroma on the sketch showed every pitched stem in G Aeolian. The odd reading comes from the noise hats.
- `analyze_bass.py` on the bass stem: bar 2 (Eb) D#2 51 %, bar 4 (Cm) C3/C2 90 %.
- `analyze_swoop.py`: the kick swoops from 254 Hz down to 96 Hz (G2 = 98 Hz) and holds.
- Stems vs kick: bass -3, lead -4, clunk -6, pops -7, chord -8, ding -9, roll -10, mid -11, clap -11, hats -16 dB.
- **60-150 Hz runs at 49-65 %** against the 29 % target, because the kick and bass are set forward. That is in line with Luggage Lock (42-72 %) and Top Battle (42-60 %). Left for the owner to judge by ear.
- **The agent has not listened to the audio.**

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Sketch seen by the owner ("Oke lanjut"); full-render key frames checked; the owner still needs to watch it |
| Event design | PASS | 20-bar event sheet in the plan; 775 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | `check_sync` PASS; nobody has yet stepped through it frame by frame with sound |
| Determinism | PASS | No randomness; frame-pure renderer reading the per-frame state from the timeline |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 7 sections; the hook follows each coin's path (how far it got), the bass halves in the rule, the drop adds chords, off-beat mids and an extra kick |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | Chord-tone and clip checks in the composer |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | -15.5 phone LUFS, max gain reduction 2.6 dB; low-mid share high (see above) |
| Visual | PASS (stills) / NOT VERIFIED (playback) | Endesga 32 + dither, HUD within the safe area, caption above y 500 |
| Loop | PASS | `check_loop.py` PASS; the camera, the B3 row (two full spiral turns, five bags in the same places), the credit and the HUD all return |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Original machine, platform and music made in code; no brand marks |
| Release | PASS | Owner approved 2026-12-14 |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Vending Machine - Square Wave Lab`.

**Caption:**

```
Ever had a vending machine spit your coin back? 🪙 It runs every coin through 3 tests. Fail one and it's out. Animated to the music.

#pixelart #techno #howitworks
```

## Facebook

**Caption** (about 140 characters, 3 hashtags):

```
Why the vending machine keeps spitting your coin back 🪙 Size, magnet, weight. Animated to the music.

#pixelart #techno #howitworks
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Vending Machine - Square Wave Lab`.

**Caption:**

```
when the vending machine eats your snack 😤 wait for it 👀 Animated to the music.

#pixelart #techno #howitworks
```

## YouTube Shorts

**Title** (33 characters):

```
How a Vending Machine Tests Coins
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner approval
- [ ] Listen to the whole track on a phone speaker (kick/bass forward; check that the hook stays audible over the hats)
- [ ] Step through 4 bars of each section with the sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Has a machine ever eaten your coin (or your snack)? 👇`
- Caption linters (`ig-caption/caption.py`, `ig-human/detect.py`) are not installed on this machine, so the captions were checked by hand against the house rules: short, casual, ≤3 hashtags, no sources.
