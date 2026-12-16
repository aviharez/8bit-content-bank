# Why Bridges Fall (E16): approved 2026-12-16 ("Approve")

Series: Scenarios (the bridge's sensors, as sound) · Channel: Square Wave Lab (`@squarewavelab`).
- Plan and event sheet: `docs/plans/bridge.md`. Sim: `sims/bridge.ts`. Composer: `music/bridge/compose.py`.
- The audio is the approved sketch v1, now built from the timeline (correlation with the sketch 0.99999). The look is the approved motion clip v1, with a bigger twist and a wider shot while the cables snap.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** The screen reads `WHY BRIDGES FALL`. A red suspension bridge spans a river
  gorge at sunset, wind streaks hit it on every beat, WIND counts up in km/h, and the monitor draws the deck's bob as
  the line you hear.
- **Why stay?** The wind keeps rising: the deck swings wider every bar, then twists, and SWAY climbs to 5.4 m. Then the
  cables start snapping, faster and faster, and CABLES counts down from 60.
- **What happens at the payoff?** Bar 17 (0:25.6): a pitch dive, and a piece of deck drops on every beat and splashes
  into the river on the &; DECK LEFT % falls. Bar 21 (0:32.0): the rest of the bridge and the main cables hit the
  water; BRIDGE GONE. Ripple rings fade over the wreck, then a white flash back to the whole bridge.
- **Which part is which sound?**
  - **Kick** (short kick_909 on D2) = a gust hits the deck (streaks burst, the deck dips); in the collapse, a piece
    lets go on the beat and splashes on the &; then a ripple ring on every beat.
  - **Acid bass 16ths** = the main cables humming (they glow); the filter opens as the wind rises.
  - **Function voices** = the monitor's line: the bob, the swing, the twist, the strain, the dive, the fall, the ripples.
  - **Blips** = each cable snapping. **Hats** = the red tower lamps. **Snare roll** = the deck shuddering.
- **Would you replay it?** NOT VERIFIED with an audience yet.

## Files

| File | Use | Spec |
|---|---|---|
| `bridge.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 38.4 s (24 bars at 150 BPM), H.264 + AAC, -13.6 LUFS integrated (phone loudness -15.5 above 200 Hz), peak -3.3 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The cables snapping, CABLES 39/60: `130 KM/H OF WIND / 60 CABLES TO SNAP` |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The same, with the headline inside |

**What's staged:** the functions, wind speeds and damage are chosen for sound and drama, not a structural model. The
post says "Staged and animated to the music."

## Music

Hard techno, **150 BPM** (12 frames a beat), **D Phrygian dominant**, 24 bars.

| Video | Tempo | Key | Kick | Bass |
|---|---|---|---|---|
| Why Subs Implode | 128.57 | Bb Phrygian | short kick_909 on Bb1, 3+3+2 | held Bb1 sub |
| Will It Fall? | 138.46 | C Phrygian | kick_909 on C2 | off-beat C1 rumble |
| Dam Break | 150 | F Phrygian | swoop onto F2 | held F1 sub |
| **This one** | **150** | **D Phrygian dominant** | **short kick_909 on D2, doubled in the collapse** | **acid 16ths, filter opening with the wind** |

**Measured checks:**
- `check_loop.py`: PASS (audio seam 0.0, level +0.4 dB; video seam 0.0).
- `check_sync.py`: encode offset 0 ms; kick 109 events max 2 ms, bass max 13 ms, hat 2 ms, snare 3 ms, lead 4 ms,
  counter 3 ms, splash 0 ms.
- **snap** reads up to 39 ms: in bar 16 the snaps are 32nds (1.5 frames apart), so half of them fall between two
  frames and the checker's window catches the neighbour; the median is 0 ms.
- Kick body measured at 71.8 Hz (D2). Bands by section (20-60 / 60-150 / 150 Hz-1 kHz / 1-5 kHz): 60-150 Hz runs
  33-42 % in the main sections and 55 % in the river section (kick and bass forward, by the house rule).
- **The agent has not listened to the audio.** The owner heard the sketch.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | PASS | Owner picked "Jembatan putus" |
| Event design | PASS | Event sheet in the plan; 511 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | Within one frame for every stem (snap: see above); not every section stepped frame by frame |
| Determinism | PASS | Seeded RNG in the sim only; the renderer is a pure function of the frame |
| Arrangement | PASS | 6 chapters; the lead function, kick pattern and parts change every 4 bars |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | One root (D), one scale (Phrygian dominant); kick and bass on D |
| Mix | PASS (numbers) | -15.5 phone LUFS, max limiter gain reduction 3.4 dB |
| Visual | PASS (frames) | Endesga 32 + dither, text above y 500; motion clip approved |
| Loop | PASS | `check_loop.py` |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Our own bridge, scene, layout and music in code; no The Lab names, layout copy or tracks |
| Release | PASS | Owner go-ahead 2026-12-16 ("Approve"); Buffer scheduled 22 Dec WIB: Facebook 08:44, TikTok 09:34, Instagram 22:41; YouTube pending (other Buffer account) |

Captions linted with `ig-caption/caption.py` and `ig-human/detect.py`: Instagram 69.2, Facebook 61, TikTok 62
(REVIEW: short casual lines by the house rule); every structural check PASS.

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Why Bridges Fall - Square Wave Lab`.

**Caption:**

```
How much wind does it take to tear a suspension bridge apart? 🌉 We turned its sensors into sound.
38 seconds, 130 km/h. It swings, it twists, 60 cables snap one by one, and the deck falls into the river piece by piece. Would you have driven across? Staged and animated to the music.

#pixelart #techno #edm
```

## Facebook

**Caption** (144 characters):

```
How much wind does it take to tear a bridge apart? We turned its sensors into sound 🌉 Staged, animated to the music.

#pixelart #techno #edm
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Why Bridges Fall - Square Wave Lab`.

**Caption:**

```
a suspension bridge in 130 km/h wind. its sensors, as sound 🌉 watch the cables 😳 staged, animated to the music

#pixelart #techno #edm
```

## YouTube Shorts

**Title** (16 characters):

```
Why Bridges Fall
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner go-ahead to post
- [ ] Listen on a phone speaker (kick and bass forward; the lead on top)
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Would you have driven across? 👇`
