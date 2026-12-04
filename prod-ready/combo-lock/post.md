# Crack the Code: approved 2026-12-05 (owner: approved, not a favourite)

Series: How Things Work (Locks #2, after Key Lock) · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A big brass 4-dial padlock on a treasure chest, "CRACK THE CODE" on top. The dials click into 1 2 3 4, one per beat, and each click is a note. On the first beat of bar 2 the shackle is yanked: CLUNK, the code window and `DIALS SET 0/4` flash red.
- **Why stay?** There are two readouts to watch: `DIALS SET n/4` and `CODE ? ? ? ?`. At bar 5 the front cuts away to show four notches and four lugs. The next try gets 3 of 4: one red lug, and it still won't open. Then the wheels are cracked one per bar, and the code fills in digit by digit.
- **What happens at the payoff?** At 0:17.6 (bar 13) the shackle springs straight up out of the body (its lugs slide up through the lined-up notches), the chest lid bursts open with gold light and coins, and `CRACKED! 3 7 0 5` appears. Then a speed-crack: every bar the shackle is slammed shut, the dials spin away, roll back into 3 7 0 5 on 16ths, and it springs open again; `OPENED x1…x8` counts it. Bars 17-18 go double time (two opens a bar). The code itself is the hook.
- **Which machine is which part?**
  - Kick = the shackle: a tug whose lugs hit the sleeves, then in the drop the shackle springing up and slamming shut.
  - Melody = the dial being turned, outlined in yellow (digit = note).
  - Hats = every detent click.
  - Bass = the sleeve under the turning dial (an octave up when it stops).
  - Held chord stabs = the green lugs, one note per set dial, a chord growing from 1 to 4 notes.
  - Mid pad = the glowing notch line or code window.
  - CLUNK = a blocked try, and every slam shut in the drop.
  - Snare roll = the shackle straining just before the drop.
  - Chord stab + clap = each open: the chest light and a coin burst.
- **Would you replay it?** NOT VERIFIED: that is your call after watching with sound. It loops: the last bars roll the dials back to frame 0's 9 0 1 2.

## Files

| File | Use | Spec |
|---|---|---|
| `combo-lock.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 32.3 s (22 bars at 163.64 BPM), H.264 + AAC, -13.6 LUFS (phone loudness -15.6 LUFS above 200 Hz), peak -2.6 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | 1080 × 1920, the first open: shackle up, lid open, coins, 4/4 dials green, code hidden (`? ? ? ?`), "CRACKED! / CAN YOU HEAR THE CODE?" |
| `cover-grid-3x4.png` | Instagram profile grid (centre 3:4 crop) | 1080 × 1440, title, readouts and caption inside |

**Source chain:**
1. `sims/combo-lock.ts` writes `public/combo-lock/timeline.json` (758 events).
2. `music/combo-lock/compose.py` reads it and writes `public/combo-lock/track.wav` and `music/combo-lock/output/report.json`.
3. `src/videos/combo-lock/` renders the video from the same timeline.

Plan: `docs/plans/combo-lock.md`.

**What's staged:** the mechanism is drawn as it works (the shackle's long leg carries a lug under each wheel, and each wheel's sleeve has one notch that must face its lug; opening lifts the shackle so the lugs pass up through the notches). The cracking is choreographed to the beat, though: each wheel sets on its bar. There is no hand on screen; the wheels turn by themselves. The post says "Staged, animated to the music."

## Music

Hard techno, 163.64 BPM (11 frames a beat), B Phrygian dominant. Kick: short punchy `kick_909` + separate sub. Lead: clipped sine. Sections:

| Bars | Section | Chords |
|---|---|---|
| 1-4 | tries | B B C B |
| 5-8 | inside | Em Em Am Am |
| 9-12 | crack | Am C Em C |
| 13-16 | drop (speed-crack) | B C Am C |
| 17-18 | drop 2 (double time) | Em Am |
| 19-22 | lock up | B C B C |

Every pitched note is a chord tone of its bar and is clipped at the chord change (the composer checks it). No two neighbouring 4-bar blocks of hook and bass are identical.

**Contrast with the last three:**
- 1000 Bricks: 150, C Aeolian, rumble kick.
- Beat Race: 128.57, A Phrygian, hard 909.
- Beat Factory: 150, F Aeolian, swoop.

This one differs from each on tempo, key and kick.

**Mix (measured):** stem levels vs the kick: sub -6, bass -5, lead -4, hats -7, set -9, mid -10, chord -7, clunk -6, clap -7, roll -9 dB.

Band balance per section (target 3/29/48/21 in 20-60/60-150/150-1k/1-5k Hz):

| Section | Balance |
|---|---|
| tries | 5/61/28/6 |
| inside | 10/35/42/13 |
| crack | 8/44/42/6 |
| drop | 4/48/36/12 |
| drop 2 | 5/23/57/14 |
| lock up | 4/61/27/8 |

**60-150 Hz runs high in the tries and lock up (61 %).** These bars have no set stabs (no cutaway), and the kick, sub and bass sit +3 dB forward as you like. I moved the bass to off-beats there (it was 68 %); the rest is reported for you to judge by ear, not pulled back.

**I have not listened to the full track; I cannot play audio here.** Bars 9-12 match the sketch you heard. The drop was rebuilt after your review (v2: speed-crack, shackle opens upward), so its music is new too.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Frame 0 shows the lock, title and readouts, and wheel 1 clicks on frame 0; needs your watch |
| Event design | PASS | 24-bar event list in the sim; every sound is an event with an entity (table above); sim asserts CLUNKs are on wrong codes, each wheel is set on its beat, and the dials end where they start |
| Clock | PASS | `check_sync.py` PASS. MP4 vs track.wav 0 ms. Per-stem p95 attack vs event frame: kick 2, sub 5, hats 19, bass 28, lead 29, set 20, mid 31, clunk 19, clap 30 ms (≤ 1 frame). Half-frame off-beat 8ths draw on the earlier frame, so the picture leads the sound by at most half a frame. Stepped the MP4 around the first CLUNK (f42-46), the first spring-open (f528-530) and the first slam (f537-541): each lands on its frame. Full 4-bar stepping of every section not done |
| Determinism | PASS | Re-ran the sim: `timeline.json` byte-identical (sha256); scene is a pure function of the frame |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | Section changes every 4 bars; 5+ parts in every section; drop v2 adds a slam clunk every open |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | All pitched notes are chord tones, clipped at chord changes |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | finish_loop master, limiter max 4.0 dB; low-mid excess in tries/lock up reported above |
| Visual | PASS (frames) | Endesga 32 + dither 3D, crisp UI, 3×, text 28 px from the sides, captions above y 500, watermark y 586 |
| Progression | PASS | cutaway (bar 5), cracking (bar 9), drop + chest + speed-crack (bar 13), double time (bar 17), lock up (bar 19) |
| Loop | PASS | `check_loop.py` PASS (audio seam 0.0; video seam ratio 2.44) |
| Build | PASS | Fresh `scripts/build.sh combo-lock ComboLock`, exit 0 |
| Packaging | PASS | MP4, both covers, this file |
| Originality | PASS | Original composition with the library's own synthesised instruments; scene built in code |
| Release | PASS | Owner approved v2 on 2026-12-05 ("kurang suka", approved anyway) |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Crack the Code - Square Wave Lab`.

**Caption** (289 characters; `ig-caption` READY, `ig-human` 55.9 REVIEW, weakest: specificity, kept number-free per the short-caption rule):

```
Comment the code you think opens this combination lock 🔒
I made it in pixel art and every dial click plays a note. Wrong code? CLUNK. The cutaway shows why: 4 hidden notches have to line up, and I'm cracking them one by one.

Staged, animated to the music.

#pixelart #techno #lockpicking
```

Facebook uses the same caption.

---

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Crack the Code - Square Wave Lab`.

**Caption** (277 characters; `ig-caption` READY, `ig-human` 54.3 REVIEW):

```
Comment the code you'd try on this combination lock 🔒
Pixel art, and each dial click's a note. Wrong code = CLUNK. Inside, 4 tiny notches decide if it opens. I crack them one at a time, then the chest blows open.

Staged, animated to the music.

#pixelart #techno #lockpicking
```

---

## YouTube Shorts

**Title** (29 characters):

```
Crack the Code (Sound On) 🔒
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`. Confirm both before posting.

**Thumbnail:** the cover, or the frame at 0:18 (shackle up, lid open, coins).

---

## Before you post

- [x] Your review and explicit go-ahead (pilot rule): approved 2026-12-05
- [ ] Listen to the whole track on a phone speaker; judge the low end in bars 1-4 and 21-24
- [ ] Step through 4 bars of each section frame by frame with sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `The code was 3 7 0 5. Kick = the shackle, melody = the dial being turned (each digit is a note), hats = every click, held chord = the green lugs, CLUNK = a wrong code.`
- [ ] Turn on auto-captions where offered
- [ ] After 48 hours, note saves, shares and replays in the README row
