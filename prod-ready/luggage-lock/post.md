# What's Inside a Suitcase Lock? (E9): approved 2026-12-11

Series: How Things Work · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules (`docs/creative-direction.md`, `docs/quality-gates.md`). Plan and bar-by-bar event sheet: `docs/plans/luggage-lock.md`.

A new take on the idea, not a remake of E4 Crack the Code. The object is a modern suitcase lock built into the side panel, not a padlock (the owner's correction on the v1 look). It has 4 dials, as the owner chose. Code: 2 4 5 8.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A red suitcase stands on a night-time baggage carousel under a BELT 4 sign. Its built-in lock rolls to 1234, the button is pushed and it CLUNKs: `LAST TRY 1234 X` in red, `LINED UP 0/4`. The title asks `WHAT'S INSIDE?`.
- **Why stay?** The lock fails again (4321), then comes apart screw by screw, so you see why. Each wheel has one notch, and a toothed bar only drops when all four notches face up. Everyone's codes fail (1111, 2222, 5555, 2468), but `LINED UP` climbs to 3/4. Will it open?
- **What happens at the payoff?** In bar 15 (`0:24.3`) the last wheel clicks to its number and the counter reads 4/4. The bar drops, both zip pulls spring out of the lock, and the zip runs round the case. The lid bursts open and the clothes fly out onto the belt. Then everything flies back in, the lid slams, the zip closes, and the wheels scroll back to the first frame.
- **Which part is which sound?**
  - **Kick + sub** = the amber beacon flashing over the belt.
  - **Rolling bass** = the LED strip on the belt edge.
  - **Lead** = each wheel click (the digit picks the note), the screws, the parts flying apart and back, the pulls swinging, the zip running, the clothes flying.
  - **CLUNK + clap** = the button blocked. **Ding** = a tooth turning green.
  - **Hats** = the yellow code marker over the dials. **Mids** = the BELT 4 sign. **Snare roll** = the thumb trembling on the button.
  - **Chord stabs** = the pulls springing out, the lid bursting and slamming.
- **Would you replay it?** NOT VERIFIED: needs the owner to watch and listen.

## Files

| File | Use | Spec |
|---|---|---|
| `luggage-lock.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 34.7 s (20 bars at 138.46 BPM), H.264 + AAC, -12.7 LUFS (phone loudness -15.5 above 200 Hz), peak -2.9 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The lid burst open, clothes in the air; `WHAT'S INSIDE?` + `COMMENT YOUR 4-DIGIT CODE`; the code is not readable |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | Both text boxes inside |

**What's staged:** the tries, clicks, button presses and opening are timed to the beat. The inner parts are simplified: the bar, hooks and springs are drawn for clarity, not copied from a real lock. Real built-in TSA locks usually have 3 dials; this one has 4. The post says "Animated to the music."

## Music

Hard techno, **138.46 BPM** (13 frames a beat), **F Phrygian**, 20 bars. It is the clipped-sine family: a short punchy `kick_909` with a separate sub, driving straight 16ths and a rolling bass.

| Bars | Section | Chords | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|
| 1-2 | hook (1234, 4321) | Fm Gb | 1 / 47 / 45 / 7 |
| 3-6 | apart (teardown) | Fm Db Fm Gb | 1 / 48 / 40 / 11 |
| 7-8 | rule (one wheel, half-time bass) | Db Ebm | 2 / 53 / 40 / 5 |
| 9-12 | everyone's codes | Fm Gb Db Ebm | 1 / 48 / 43 / 8 |
| 13-14 | build (snare roll) | Db Ebm | 1 / 72 / 23 / 4 |
| 15-18 | drop (open, zip, lid, clothes) | Fm Gb Db Ebm | 1 / 45 / 45 / 9 |
| 19-20 | turn (close, reset) | Fm Gb | 1 / 47 / 43 / 10 |

**Contrast vs the last three:**

| Video | Tempo | Key | Kick | Groove |
|---|---|---|---|---|
| Claw Duel | 150 | C# Aeolian | swoop | bouncy off-beat |
| Top Battle | 128.57 | C Aeolian | hard 909 | bouncy off-beat |
| Sewing Machine | 150 | D Aeolian | swoop | rolling acid 16ths |
| **This one** | **138.46** | **F Phrygian** | **short 909 + separate sub** | **driving straight 16ths** |

**Measured checks:**
- `check_loop.py`: PASS (audio seam 0.04 × p99 step, level -0.7 dB; video seam ratio 3.65).
- `check_sync.py`: **FAIL**, details:
  - Encode offset: 0 ms.
  - Within one frame: kick, sub, chord, clunk, ding, pops, clap (2 ms after a 28 ms pre-roll for its slow attack), lead (p95 31 ms), roll (33 ms).
  - Over one frame:
    - Bass: p95 35 ms (1.05 frames).
    - Mid: max 39 ms.
    - Hats: +39 ms on every event. That is the edge of the checker's search window. Measured directly on the stem, the hat starts on the beat, so they were left alone.
  - The 16ths sit 3.25 frames apart, so the picture snaps up to a quarter frame from the sound.
- Composer: every pitched note is a chord tone, clipped at each chord change. No identical neighbouring 4-bar blocks of hook and bass.
- `analyze_audio.py`: every band reads 137.2 BPM except the hat band, which first reads 92.2 (137.2 second).
- `analyze_bass.py`: bass notes on the chord roots (bass stem F2 51 %, F#2 23 %, C#2 19 % in bars 1-2). The low end dips between kicks (min/max 0.18), the same as Crack the Code's short-kick design.
- Stems vs kick: sub -3, bass -2, lead -3, clunk -6, pops -7, ding -9, chord -8, hats -10, mid -11, clap -11, roll -10 dB.
- **60-150 Hz runs at 45-53 % (72 % in the build)** against the 29 % target, and 1-5 kHz at 4-11 % against 21 %. This is because the kick and bass are set forward (the owner's preference). Left for the owner to judge by ear.
- **The audio has not been listened to by the agent.**

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Look v2 seen by the owner ("4 dial aja, lanjut"); full-render key frames checked; needs the owner to watch |
| Event design | PASS | 20-bar event sheet in the plan; 752 events, each tied to a visible part |
| Clock | FAIL (marginal) / NOT VERIFIED | `check_sync` bass p95 1.05 frames, hats flagged at the window edge (see above); frame-by-frame with sound by a person not done |
| Determinism | PASS | No randomness; frame-pure renderer reading the per-frame state from the timeline |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 7 sections; the hook follows the digits, the bass halves in the rule, the drop adds chords, flashing mids and 16th hats |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | Chord-tone and clip checks in the composer |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | -15.5 phone LUFS, max GR 4.1 dB; low-mid share high (see above) |
| Visual | PASS (stills) / NOT VERIFIED (playback) | Endesga 32 + dither, HUD within the safe area, captions above y 500 |
| Loop | PASS | `check_loop.py` PASS; the camera, the digits 8 3 6 7, the face plate, the screws and the HUD all return by the last frame |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Original suitcase, hall and music made in code; no brand marks |
| Release | PASS | Owner approved 2026-12-11 |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Suitcase Lock - Square Wave Lab`.

**Caption:**

```
What's your 4-digit code? 🔐 Drop it in the comments.

We took a suitcase lock apart to see why 1234 never works. Animated to the music.

#pixelart #techno #howitworks
```

## Facebook

**Caption** (about 150 characters, 3 hashtags):

```
Why 1234 never opens it 🔐 We took a suitcase lock apart. What's your 4-digit code? Animated to the music.

#pixelart #techno #howitworks
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Suitcase Lock - Square Wave Lab`.

**Caption:**

```
What's inside a suitcase lock? 🔐 comment your 4-digit code 👇 Animated to the music.

#pixelart #techno #howitworks
```

## YouTube Shorts

**Title** (29 characters):

```
What's Inside a Suitcase Lock
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner approval
- [ ] Listen to the whole track on a phone speaker (kick/bass forward; check the hook stays audible)
- [ ] Step through 4 bars of each section with sound on (the hats and the bass were flagged by `check_sync`)
- [ ] Same day on all platforms
- [ ] Pin a first comment: `The lock only opens when all 4 notches line up. Did anyone guess 2458? 👀`
