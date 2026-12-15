# How a Dam Breaks (E13): approved 2026-12-15 ("Wah oke sih ini", then "Boleh" to post)

Series: Scenarios (the dam's sensors, as sound) · Channel: Square Wave Lab (`@squarewavelab`).
- This is the first video after the 2026-12-15 pivot to dramatic scenarios (`docs/reference-the-lab.md`).
- Plan and event sheet: `docs/plans/dam-break.md`. Sim: `sims/dam-break.ts`. Composer: `music/dam-break/compose.py`.
- The audio is the approved sketch v5 ("pake resep mereka"), now built from the timeline.
- The sub-line "THE DAM'S SENSORS, AS SOUND" is ours, chosen instead of The Lab's "its last N seconds, as math".

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?**
  - The screen reads `HOW A DAM BREAKS` and shows a concrete dam at night, with blue water behind it and a small town below.
  - The dam face throbs red on every 8th.
  - A monitor draws the same throb you hear: `HEIGHT = THE PITCH YOU HEAR`.
  - The counter `BREACH IN 23.6 S` is running.
- **Why stay?** The countdown, and the story escalating chapter by chapter, with the colour going green to amber to red:
  1. `IT'S LEAKING`: spurts from cracks, more every bar.
  2. `IT KEEPS RISING`: the gauge lights step by step and `WATER` reads 94%.
  3. `THE LEAKS JOIN UP`: one crack spurts with the gaps halving until it is one jet.
  4. `IT GOES QUIET`: everything dims, the crack creaks open, one last drop.
- **What happens at the payoff?** Bar 17 (0:25.6), on the pitch dive and a white flash:
  - The middle blocks burst out and `BREACHED 0.0 S` blinks.
  - The flood runs down the valley and swallows the town; its windows go dark.
  - The siren lamps wail with the siren's pitch, while the opening throb returns as the flood surging.
  - A white flash leads back into the first frame.
- **Which part is which sound?**
  - **Kick** (swoop onto F2) = the orange crest lamps.
  - **F1 sub** = the pedal under every bar but the silence.
  - **Lead** = the function voice, which the monitor draws: the throb (the dam face's red pulse, later the flood surging), the water-level steps (the gauge), the dive (the wall bursting).
  - **Siren voice** = the town's siren lamps.
  - **Blips** = each spurt, each gap spurt, the last drop and each splash of debris.
  - **Groan** = the crack opening in the silence.
  - **Hats** = the tower strobe.
- **Would you replay it?** The owner says it is OK. Replay value is NOT VERIFIED with an audience yet.

## Files

| File | Use | Spec |
|---|---|---|
| `dam-break.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 38.4 s (24 bars at 150 BPM), H.264 + AAC, -11.2 LUFS integrated (phone loudness -15.6 above 200 Hz), true peak -2.9 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | The burst frame: `IT HELD FOR YEARS / THEN THIS:` |
| `cover-grid-3x4.png` | Instagram grid (centre 3:4 crop) | The burst and the headline inside |

**What's staged:**
- The functions are chosen for sound and drama, not a hydraulic model. The countdown and percentages are part of the story.
- The post says "Staged and animated to the music."

## Music

Hard techno, **150 BPM** (12 frames a beat), **F Phrygian**, 24 bars. The style:
- One pedal: a swoop kick onto F2 plus a clipped F1 sub, in every bar but the break.
- The lead is a numpy-synthesised function voice (owner's choice A), with the siren as a second voice in the breach.
- The ending follows The Lab's recipe: escalation, a one-bar break, then the drop with a pitch dive. The opening throb returns with the siren.

**Contrast vs the last three:**

| Video | Tempo | Key | Kick | Lead |
|---|---|---|---|---|
| Elevator | 128.57 | D Aeolian | hard 909 | clipped sine + acid 16ths |
| Vending machine | 150 | G Aeolian | swoop onto G2 | clipped sine |
| Luggage lock | 138.46 | F Phrygian | punchy 909 + sub | clipped sine |
| **This one** | **150** | **F Phrygian** | **swoop onto F2 + held F1 sub pedal** | **continuous-pitch function voices (throb, steps, dive, siren)** |

**Measured checks:**
- `check_loop.py`: PASS. Audio seam 0.04 × p99 step, level -0.3 dB. Video seam ratio 0.0: both ends are full white.
- `check_sync.py`: PASS, with an encode offset within one frame. Per stem:
  - kick: 108 events, max 10 ms;
  - hats: 76, max 2 ms;
  - sub: 23, max 4 ms;
  - siren: 2, max 4 ms.
- The function voice, drips, gaps and echoes have no stem under the event's name, so `check_sync` skipped them. They are synthesised at the event's exact beat from the same timeline.
- Frames at 19.2 s (the first gap spurt) and 25.6 s (the burst) were checked: the picture and the event land on the same frame.
- Mono (side/mid 0.0).
- The function lead is not tied to chords. It sits on F Phrygian over an F pedal: every turning point is on F or C, and the break groans F/Gb on purpose.
- **The agent has not listened to the audio.** The owner heard the sketch and this video.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | PASS | Owner: "Wah oke sih ini" |
| Event design | PASS | Event sheet in the plan; 373 events, each tied to a visible part |
| Clock | PASS (numbers) / NOT VERIFIED | `check_sync` PASS for kick, hat, sub, siren; 2 spots checked frame by frame, not every section |
| Determinism | PASS | Seeded RNG in the sim only; the renderer is a pure function of the frame |
| Arrangement | PASS | 7 chapters; something changes every 4 bars; a break, then a drop with the opening motif returning |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | One root (F) and one scale; the siren turns on F/C |
| Mix | PASS (numbers) | -15.6 phone LUFS, max limiter gain reduction 3.4 dB |
| Visual | PASS (stills) | Endesga 32 + dither, text inside the safe area (above y 500) |
| Loop | PASS | `check_loop.py` |
| Packaging | PASS | MP4, covers, post.md, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Our own dam, town and music in code; our own sub-line; no The Lab names, layout copy or tracks |
| Release | PASS | Owner go-ahead 2026-12-15; Instagram scheduled 19 Dec 22:41 WIB; Facebook + TikTok saved as Buffer drafts (free plan's 10 scheduled posts full); YouTube pending (other Buffer account) |

- Captions were linted with `ig-caption/caption.py` and `ig-human/detect.py`:
  - **Instagram:** human score 84 PASS. Only warning: no explicit call to action, since the question is the ask.
  - **TikTok and Facebook:** 62 REVIEW. They are short, casual lines by the house rule.

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Dam Break - Square Wave Lab`.

**Caption:**

```
How does a dam break? 🌊 We turned its sensors into sound.
38 seconds. It throbs, it leaks, 64 leaks join into one jet, then it goes dead quiet. When would you've run? Staged and animated to the music.

#pixelart #techno #edm
```

## Facebook

**Caption** (140 characters):

```
How does a dam break? We turned its sensors into sound. Wait for the quiet part 🌊 Staged, animated to the music.

#pixelart #techno #edm
```

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Dam Break - Square Wave Lab`.

**Caption:**

```
the dam's sensors, as sound 🌊 wait for the quiet part 😳 staged, animated to the music

#pixelart #techno #edm
```

## YouTube Shorts

**Title** (16 characters):

```
How a Dam Breaks
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`.

---

## Before you post

- [x] Owner go-ahead to post
- [ ] Listen on a phone speaker (kick and sub forward; the function lead on top)
- [ ] Same day on all platforms
- [ ] Pin a first comment: `When would you have run? 👇`
