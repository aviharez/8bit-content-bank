# Inside Your Engine: approved 2026-12-08

Series: How Things Work · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules, from the Gemini storyboard you brought (sketch v2 approved 2026-12-08)

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A red engine block cut open, `INSIDE YOUR ENGINE` on top, `RPM 800` and `SLOW-MO 23x`. Frame 0 is a spark: the chamber of cylinder 1 explodes in orange and an orange arrow shoves the piston down. Then grey smoke blobs leave up the exhaust (grey arrow out of the stack). There are no words, only colours and one arrow per stroke.
- **Why stay?** You see one full cycle and can follow it:
  - blue air and fuel pop in through the intake;
  - the piston squeezes them yellow;
  - spark, fire;
  - smoke out.

  At bar 5 the rest of the block cuts open: four cylinders, the numbers lighting `1 3 4 2` as each fires. Then the RPM readout climbs: 1,600, 3,200, 6,400, and the block starts to glow.
- **What happens at the payoff?** At 0:20.8 (bar 13) the readout turns red, `RPM REDLINE 6,400`. Every exhaust stroke shoots a flame out of its stack, in firing order, and the whole block glows orange-hot. At bar 15 the revs drop to 800, the block closes and the camera dives back into cylinder 1, landing on frame 0's spark.
- **Which machine is which part?**
  - Kick = a stroke starting in cylinder 1, alone. With four cylinders, the spark on each beat.
  - Clap = the spark on beats 2 and 4.
  - Chord stab = cylinder 1's fireball.
  - Pulse = the fireball pulsing, and at speed the off-beat spark.
  - Melody = cylinder 1's gas, blob by blob: smoke out falls, air in rises, the squeeze climbs on 16ths. A harmony voice plays the same blobs underneath.
  - Rolling bass = the 8 timing bolts on cylinder 1's crank pulley; the one at the pointer lights on each note.
  - Pad = the exhaust stacks glowing hot.
  - Hats = smoke puffs, which become flames at redline.
  - Snare roll = the sparks in the climb (bars 11-12).
- **Would you replay it?** NOT VERIFIED: that is your call after watching with sound. It loops: bar 16 ends on the squeeze that leads into frame 0's spark.

## Files

| File | Use | Spec |
|---|---|---|
| `four-stroke.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 27.7 s (16 bars at 138.46 BPM), H.264 + AAC, -14.3 LUFS (phone loudness -15.5 LUFS above 200 Hz), peak -3.2 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | 1080 × 1920, the drop: four cylinders, flames out of the stacks, `RPM REDLINE 6,400` |
| `cover-grid-3x4.png` | Instagram profile grid (centre 3:4 crop) | 1080 × 1440, title and readouts inside |

**Source chain:**
1. `sims/four-stroke.ts` writes `public/four-stroke/timeline.json` (633 events).
2. `music/four-stroke/compose.py` reads it and writes `public/four-stroke/track.wav` and `music/four-stroke/output/report.json`.
3. `src/videos/four-stroke/` renders the video from the same timeline.

Plan: `docs/plans/four-stroke.md`.

**What's staged:**
- **Accurate:** the four strokes, the valve timing (each valve opens for its stroke), the firing order 1-3-4-2 and the slider-crank motion of each piston.
- **Honest numbers:** the picture is always exactly 23x slower than the RPM it names. The RPM climbs in doublings (800, 1,600, 3,200, 6,400) so every stroke lands on the beat.
- **Drawn for clarity:** the gas is drawn as coloured blobs.
- **For the payoff:** flames out of the stacks at redline. Real engines only do this sometimes (afterfire).

The post says "Animated to the music."

## Music

Hard techno, 138.46 BPM (13 frames a beat), G Phrygian. Kick: `kick_909` driven and tuned low. Lead: clipped sine, with a second voice under it. Sections:

| Bars | Section | Chords | Hook |
|---|---|---|---|
| 1-4 | one cylinder, a stroke per 2 beats | Gm Gm Ab Ab | A, A' |
| 5-8 | four cylinders, a stroke per beat | Eb Cm Bb Ab | B |
| 9-10 | rev, a stroke per 8th | Gm Ab | C |
| 11-12 | climb, a stroke per 16th, snare roll | Eb Ab | C' (rising) |
| 13-14 | drop, redline flames | Gm Ab | D |
| 15-16 | turn, back to 800 | Cm Ab | A answer |

Every pitched note is a chord tone of its bar and is clipped at the chord change (the composer checks it). The hook changes every section; no two neighbouring bars repeat.

**Contrast with the last three:**
- Crack the Code: 163.64, B Phrygian dominant, punchy kick + sub.
- Beat Race: 128.57, A Phrygian, hard 909.
- Beat Factory: 150, F Aeolian, swoop.

This one differs from each on tempo, key and kick.

**Richer, as you asked (like eight-bits):** on top of kick, clap, stab, lead and hats there are:
- a rolling bass, 8ths then 16ths, an octave up on every other note;
- a fireball pulse dyad;
- a held pad;
- a harmony voice under the lead.

So there are 6 to 9 parts at once.

**Mix (measured):** stem levels vs the kick: bass -6, pulse -8, pad -11, lead -2, harmony -6, stab -7, clap -6, snare -8, hats -5 dB. Kick and bass are +3 dB forward.

Band balance per section (target 3/29/48/21 in 20-60/60-150/150-1k/1-5k Hz):

| Section | Balance |
|---|---|
| one | 7/25/46/22 |
| four | 3/36/41/20 |
| rev | 5/30/38/27 |
| climb | 2/34/44/20 |
| drop | 5/32/41/22 |
| turn | 4/29/41/26 |

60-150 Hz runs about 7 points over in bars 5-8. That's the kick and bass you like forward; reported for you to judge by ear, not pulled back.

**Pitch check:** measured on the stems, lead D5/G5, pad D3/G3/Bb3 and bass G1 are in tune. The bass follows the chord roots G, Ab, Eb, C. (`analyze_audio`'s key guess says "F# major"; that comes from the noise of the hats and the kick's pitch sweep, not from the notes.)

**I have not listened to the track; I cannot play audio here.** Bars 1-8 are the sketch you approved. Bars 9-16 are new.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Frame 0 shows the cutaway, title, readouts and a spark; needs your watch |
| Event design | PASS | 16-bar event list in the sim. Every sound is an event with an entity (above). The sim asserts the firing order 1-3-4-2 and that the crank ends on cylinder 1's spark |
| Clock | PASS | `check_sync.py` PASS. MP4 vs track.wav 0 ms. Per-stem p95 attack vs event frame: kick 2, stab 1, bass 20, hats 19, lead 20, snare 19, pulse 21, clap 31, pad 33 ms (≤ 1 frame). Checked with stills in every section; a full frame-by-frame 4-bar step-through with sound was not done |
| Determinism | PASS | Fresh build: `timeline.json` sha256 identical; scene is a pure function of the frame |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | A new section at bars 5, 9, 11, 13, 15; 6+ parts in every section |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | All pitched notes are chord tones, clipped at chord changes; stem pitches measured in tune |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | finish_loop master, limiter max 3.6 dB; low-mid excess in bars 5-8 reported above |
| Visual | PASS (frames) | Endesga 32 + dither 3D, crisp UI, 3×, text 28 px from the sides, captions above y 500, watermark y 586 |
| Progression | PASS | four cylinders (bar 5), rev (9), climb (11), redline drop (13), back to one (15) |
| Loop | PASS (audio) / see note (video) | Audio seam 0.04. `check_loop.py` video FAIL (ratio 5.8) is the spark on frame 0. That jump (14.2) is the same as every spark inside the video: frame 104 14.0, 208 20.6, 728 17.6. The last frame is the squeeze, in the same camera and state, and leads into it |
| Build | PASS | Fresh `scripts/build.sh four-stroke FourStroke`, exit 0 |
| Packaging | PASS | MP4, both covers, this file |
| Originality | PASS | Original composition with the library's own synthesised instruments; scene built in code |
| Release | PASS | Owner approved on 2026-12-08 ("oke approve") |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Inside Your Engine - Square Wave Lab`.

**Caption** (279 characters; `ig-caption` READY, `ig-human` 78.5 PASS):

```
Comment your guess: how fast do these 4 cylinders spin at redline? 👀
I slowed one down 23x so you can see it: air and fuel in, squeeze, spark, smoke out. Then all four fire in turn, 1-3-4-2, and my car engine keeps climbing.

Animated to the music.

#pixelart #techno #carengine
```

Facebook uses the same caption.

---

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Inside Your Engine - Square Wave Lab`.

**Caption** (254 characters; `ig-caption` READY, `ig-human` 70.9 REVIEW, weakest: voice):

```
Comment the RPM you think these 4 cylinders hit at redline 🔥
First one cylinder at 23x slow-mo: air in, squeeze, spark, smoke out. Then all four take turns, 1-3-4-2, and I just let my car engine rev.

Animated to the music.

#pixelart #techno #carengine
```

---

## YouTube Shorts

**Title** (31 characters):

```
Inside Your Engine at Redline 🔥
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`. Confirm both before posting.

**Thumbnail:** the cover, or the frame at 0:22 (redline flames).

---

## Before you post

- [x] Your review and explicit go-ahead (pilot rule): approved 2026-12-08
- [ ] Listen to the whole track on a phone speaker; judge the low end in bars 5-8
- [ ] Step through 4 bars of each section frame by frame with sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Redline here is 6,400 RPM: that's over 200 sparks a second across 4 cylinders, shown 23x slower. Kick = each spark, melody = cylinder 1's gas going in and out, bass = the bolts on its crank pulley.`
- [ ] Turn on auto-captions where offered
- [ ] After 48 hours, note saves, shares and replays in the README row
