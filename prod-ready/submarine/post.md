# Why Subs Implode (E15): approved 2026-12-16 ("Approved")

Series: Scenarios (the sub's sensors, as sound) · Channel: Square Wave Lab (`@squarewavelab`).
- Plan and event sheet: `docs/plans/submarine.md`. Sim: `sims/submarine.ts`. Composer: `music/submarine/compose.py`.
- The audio is the approved sketch v1, now built from the timeline. The look is the approved look v2.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** The screen reads `WHY SUBS IMPLODE`. A yellow sub dives under the bright
  surface, DEPTH counts down 15 m on every beat, and the monitor draws the same step-down line you hear.
- **Why stay?** Arrows of water pressure squeeze the hull and grow redder with depth. Bolts pop, seams leak faster and
  faster, HULL % falls, and DEPTH heads for the 1000 m the sub was built for.
- **What happens at the payoff?** Bar 17 (0:29.9): a flash and a pitch dive at 1000 m, DEPTH turns red, and a dent
  lands on every beat, caving the hull in where it hits. Bar 21 (0:37.3): the implosion, a white flash, the hull folds
  and scatters. Silence but the sonar, bubbles rising one note higher each, then a white flash back to the surface.
- **Which part is which sound?**
  - **Kick** (short kick_909 on Bb1) = the nose lamps flash and the pressure arrows shove in.
  - **Held Bb1 sub** = the water pressure (gone in the silence after the implosion).
  - **High Bb ping** = the sonar ring on every bar's 1.
  - **Function voices** = the monitor's line: diving, the squeeze, the alarm, the dive, the dents.
  - **Blips** = each bolt, each leak spurt, each bubble. **Hats** = the red alarm lamp.
- **Would you replay it?** NOT VERIFIED with an audience yet.

## Files

| File | Use | Spec |
|---|---|---|
| `submarine.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 44.8 s (24 bars at 128.57 BPM), H.264 + AAC, -13.8 LUFS integrated (phone loudness -15.5 above 200 Hz), peak -3.3 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The dented hull at 1153 m, HULL 18%: `BUILT FOR 1000 M / IT KEPT SINKING` |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The same, with the headline inside |

**What's staged:** the functions, depths and damage are chosen for sound and drama, not a hull model. The post says
"Staged and animated to the music."

## Music

Hard techno, **128.57 BPM** (14 frames a beat), **Bb Phrygian**, 24 bars.

| Video | Tempo | Key | Kick | Bass |
|---|---|---|---|---|
| Will It Fall? | 138.46 | C Phrygian | kick_909 four on the floor on C2 | off-beat C1 rumble |
| Dam Break | 150 | F Phrygian | swoop onto F2 | held F1 sub |
| Elevator | 128.57 | D Aeolian | 909 | acid 16ths |
| **This one** | **128.57** | **Bb Phrygian** | **short kick_909 on Bb1: 3+3+2, four, doubled** | **held Bb1 sub** |

**Measured checks:**
- `check_loop.py`: PASS (audio seam 0.0, level +3.4 dB; video seam 0.0, both ends full white).
- `check_sync.py`: encode offset 0 ms; kick 92 events max 2 ms, sub max 4 ms, hat max 3 ms, ping max 1 ms, lead max
  4 ms, counter 3 ms, bubble max 1 ms, implosion 0 ms.
- **bolt** and **leak** read 39 ms, which the checker mis-measures. Measured directly on the stems, every attack is on
  its exact beat and lands 0-17 ms (at most half a frame) before its frame. The 16ths fall on half frames at 14 frames
  a beat. Leak spurts at the end are only 29 ms apart, and the checker's window (-10..+40 ms) catches the neighbour.
- Kick and sub both measured at 58.2 Hz (Bb1).
- **The agent has not listened to the audio.** The owner heard the sketch.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | PASS | Owner picked "Kapal selam tenggelam" |
| Event design | PASS | Event sheet in the plan; 396 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | Within one frame for every stem (bolt/leak: see above); not every section stepped frame by frame |
| Determinism | PASS | Seeded RNG in the sim only; the renderer is a pure function of the frame |
| Arrangement | PASS | 6 chapters; the kick pattern, lead function and parts change every 4 bars |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | One root (Bb), one scale (Phrygian); kick and sub on Bb1 |
| Mix | PASS (numbers) | -15.5 phone LUFS, max limiter gain reduction 3.4 dB |
| Visual | PASS (frames) | Endesga 32 + dither, text above y 500 |
| Loop | PASS | `check_loop.py` |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Our own sub, scene, layout and music in code; no The Lab names, layout copy or tracks |
| Release | PASS | Owner go-ahead 2026-12-16 ("Approved"); Buffer scheduled 21 Dec WIB: Facebook 08:44, TikTok 09:34, Instagram 22:41; YouTube pending (other Buffer account) |

Captions linted with `ig-caption/caption.py` and `ig-human/detect.py`: Instagram 70.8, Facebook 61, TikTok 62
(REVIEW: short casual lines by the house rule); every structural check PASS.

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Why Subs Implode - Square Wave Lab`.

**Caption:**

```
How deep can a sub go before the ocean crushes it? 🌊 We turned its sensors into sound.
45 seconds, 1240 m down. 46 bolts pop, 120 leaks spray, 15 dents land on the beat, and the arrows show the water pushing harder every 15 m. Would you have turned back? Staged and animated to the music.

#pixelart #techno #edm
```

## Facebook

**Caption** (144 characters):

```
How deep can a sub go before the ocean crushes it? We turned its sensors into sound 🌊 Staged, animated to the music.

#pixelart #techno #edm
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Why Subs Implode - Square Wave Lab`.

**Caption:**

```
a sub sinking to 1240 m, past its crush depth. its sensors, as sound 🌊 watch the hull 😳 staged, animated to the music

#pixelart #techno #edm
```

## YouTube Shorts

**Title** (16 characters):

```
Why Subs Implode
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner go-ahead to post
- [ ] Listen on a phone speaker (kick and sub forward; the lead on top)
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Would you have turned back? 👇`
