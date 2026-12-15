# Will It Fall? (E14): approved 2026-12-16 ("Ok approved")

Series: Scenarios (the tower's sensors, as sound) · Channel: Square Wave Lab (`@squarewavelab`).
- Plan and event sheet: `docs/plans/earthquake.md`. Sim: `sims/earthquake.ts`. Composer: `music/earthquake/compose.py`.
- The audio is the approved sketch v4, with the ending rewritten for the collapse the owner chose ("Roboh beneran").
- It is now built from the timeline.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?**
  - The screen reads `WILL IT FALL?` and shows a tower with a gold ball in its crown, through a control-room window.
  - A paper recorder draws a red line that twitches on every 16th, the same tremor you hear, and the readout says `M 3.1 LIGHT`.
- **Why stay?** The question in the title, and the shaking growing chapter by chapter:
  1. The tower sways, wider every bar.
  2. The ball swings against it and the sway shrinks.
  3. Aftershocks come faster and faster, and the magnitude climbs to `M 5.8`.
- **What happens at the payoff?** Bar 17 (0:27.7), on a pitch dive and a white flash:
  - The camera dives through the window to the tower, which swings full while the ball fights it.
  - In bar 20 the ball's cables snap.
  - In bar 21 the top half breaks off and falls into the city, and the 28 floors below drop one by one, each a note lower.
  - Then about 0.6 s of silence, the dust, the ground still humming, and a white flash into the first frame.
- **Which part is which sound?**
  - **Kick** (kick_909 on C2) = the ground thump (the city jolts).
  - **C1 rumble** (off-beats) = the mug and the pencil hopping on the desk.
  - **Function voices** = the red pen and the tower (tremor, sway, dive, full swing, fall), and the blue pen and the gold ball.
  - **Blips** = each aftershock spike, each rattling window, the cable snap, the crash and each floor.
  - **Hats** = the red warning lamp on the mast.
- **Would you replay it?** The owner approved it. Replay value is NOT VERIFIED with an audience yet.

## Files

| File | Use | Spec |
|---|---|---|
| `earthquake.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 41.6 s (24 bars at 138.46 BPM), H.264 + AAC, -13.5 LUFS integrated (phone loudness -15.5 above 200 Hz), peak -3.7 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The top half tipping over: `BUILT FOR QUAKES / THEN THIS ONE HIT` |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The same, with the headline inside |

**What's staged:**
- The functions are chosen for sound and drama, not an engineering model.
- A real tuned mass damper does not snap like this.
- The post says "Staged and animated to the music."

## Music

Hard techno, **138.46 BPM** (13 frames a beat), **C Phrygian**, 24 bars. Contrast vs the last three (details in the plan):

| Video | Tempo | Key | Kick | Lead |
|---|---|---|---|---|
| Dam Break | 150 | F Phrygian | swoop onto F2 | function voices |
| Elevator | 128.57 | D Aeolian | hard 909 | clipped sine + acid 16ths |
| Vending machine | 150 | G Aeolian | swoop onto G2 | clipped sine |
| **This one** | **138.46** | **C Phrygian** | **kick_909 on C2 + off-beat C1 rumble** | **two function voices (tower, ball) + event blips** |

**Measured checks:**
- `check_loop.py`: PASS. Audio seam 0.0 × p99 step, level +0.7 dB. Video seam 0.0: both ends are full white.
- `check_sync.py`: the encode offset is 0 ms. Per stem:
  - kick: 94 events, max 7 ms;
  - rumble: 86, max 10 ms;
  - tower: 7, max 5 ms;
  - damper: 3, max 6 ms;
  - snap and crash: within 1 ms.
- The **hat** reads +39 ms, but the checker mis-measures it:
  - Hats are on the half beat, which is 6.5 frames at 13 frames a beat, so the lamp blink lands on the next whole frame, 17 ms after the sound. That is half a frame.
  - The checker's search window starts at -10 ms, so it misses the true attack.
  - The hat stem's attack was checked directly: it starts on the exact half beat.
- Jolts, rattles and floors have no stem under the event's name, so `check_sync` skipped them. They are synthesised at the event's exact beat from the same timeline.
- The pen jump on each jolt was checked frame by frame around 0:22.
- Mono.
- **The agent has not listened to the audio.** The owner heard the sketches and the video.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | PASS | Owner picked "Gedung vs gempa"; approved "Ok approved" |
| Event design | PASS | Event sheet in the plan; 452 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | `check_sync` within one frame for every measured stem (hat: half-frame rounding, see above); not every section stepped frame by frame |
| Determinism | PASS | Seeded RNG in the sim only; the renderer is a pure function of the frame |
| Arrangement | PASS | 8 chapters; something changes every 4 bars or less; the collapse breaks the pedal and the bar-1 texture returns |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | One root (C) and one scale (Phrygian); the ball sits a consonance under the tower |
| Mix | PASS (numbers) | -15.5 phone LUFS, max limiter gain reduction 3.0 dB |
| Visual | PASS (stills) | Endesga 32 + dither, text inside the safe area (above y 500) |
| Loop | PASS | `check_loop.py` |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Our own console layout, tower and music in code; our own sub-line; no The Lab names, layout copy or tracks |
| Release | PASS | Owner go-ahead 2026-12-16 ("Ok approved"); scheduled 20 Dec (WIB): Facebook 08:44, TikTok 09:34, Instagram 22:41; YouTube pending (other Buffer account) |

- Captions were linted with `ig-caption/caption.py` and `ig-human/detect.py`:
  - **Instagram:** human score 79 PASS. Only warning: no explicit call to action, since the question is the ask.
  - **TikTok and Facebook:** 62 / 55 REVIEW. They are short, casual lines by the house rule.

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Will It Fall - Square Wave Lab`.

**Caption:**

```
Would this tower survive a big earthquake? 🏙️ We turned its sensors into sound.
42 seconds. A 4-cable gold ball up top swings against every sway, and it's holding. Then 120 aftershocks. Then the big one. Would you've stayed inside? Staged and animated to the music.

#pixelart #techno #edm
```

## Facebook

**Caption** (154 characters):

```
Would this tower survive a big earthquake? We turned its sensors into sound. Watch the gold ball 🏙️ Staged, animated to the music.

#pixelart #techno #edm
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Will It Fall - Square Wave Lab`.

**Caption:**

```
a tower's quake sensors, as sound 🏙️ watch the gold ball 😳 staged, animated to the music

#pixelart #techno #edm
```

## YouTube Shorts

**Title** (13 characters):

```
Will It Fall?
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner go-ahead to post
- [ ] Listen on a phone speaker (kick and rumble forward; the tower voice on top)
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Would you have stayed inside? 👇`
