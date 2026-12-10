# Red vs Blue: Claw Duel. Built 2026-12-10, approved by the owner 2026-12-11

Series: Red vs Blue (#2, after Beat Race) · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A red and a blue claw machine share one cabinet in a neon arcade. The HUD reads `RED 0 - 0 BLUE` and `FIRST TO 3 PRIZES`. On frame 0 the red claw is already down on a yellow bear: it grabs it, lifts it, and the bear slips out (0:00.6). Meanwhile the blue claw walks over its pile on the beat. The camera opens wide and zooms in by 0:03.
- **Why stay?** The score: the two claws take turns, and each bar is a try. Each try ends one of four ways: in the chute (clap, a score lamp, the door flap), a slip, a whiff, or a prize bouncing off the striped lip. The score goes 0-1, 1-1, 1-2, 2-2, then `NEXT PRIZE WINS`. Both claws go for the gold prizes and both slip. Then it becomes a race: in bar 15 both land on their gold prize together and lift it on alternating 16ths (red, then blue), and both carry it toward their chute.
- **What happens at the payoff?** Bar 16 (0:24) holds its breath: no kick, no bass. Both claws hang at the front and tremble on a snare roll. Blue's gold capsule slips out early, CLUNKs on the striped lip and bounces back onto the pile. Red's prongs creep open, and the gold bear drops in on the downbeat of bar 17 (0:25.6): `RED WINS!`, the red marquee floods, and the beaten blue claw drifts home as its half goes dark. Then the jackpot: red grabs one more prize every bar (`JACKPOT x1…x4`). In the turn, the lamps go out one by one and every prize rains back onto the piles (0-0). Red steps onto the yellow bear again: frame 0.
- **Which machine is which part?**
  - Kick = the gantry's ka-chunk on every beat (both claws jolt, the marquee edges flash). On a dropper's downbeat it is the claw landing.
  - Melody = the claws themselves. Red is the lead, Blue the stab an octave up. Position over the pile is the note: over the chute is the root, by the divider the highest. The stepper's 8th steps and its stop are the call; the dropper's 16th carry back to the chute is the answer. They never play on the same 16th.
  - Prong stab = the prongs closing on a prize and opening to let go. A whiff is low and soft. A slip is three falling notes as the prize drops back.
  - Bass = the claws bobbing up on their cables on the off-beats, and the winch reeling on 16ths during a lift; rolling 16ths in the drop.
  - Hats = the chaser light on each control ledge, and the prizes raining back in bar 22.
  - Mid = the glass boxes glowing in the chord's colour (white C#m, warm A, pink F#m); the marquees flash on the off-beats in the build and the drop.
  - Clap = a prize landing in the chute. Chord stab = the marquee flooding on the win and every jackpot. Clunk = a prize hitting the lip. Snare roll = both claws trembling in bar 16.
- **Would you replay it?** NOT VERIFIED: that is your call after watching with sound. It loops: the last frame is the wide shot of frame 0, with red about to land on the yellow bear.

## Files

| File | Use | Spec |
|---|---|---|
| `claw-duel.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 38.4 s (24 bars at 150 BPM), H.264 + AAC, -12.4 LUFS (phone loudness -15.6 LUFS above 200 Hz), peak -3.4 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | 1080 × 1920: red lifting the gold bear (bar 15), "CLAW DUEL / RED vs BLUE" |
| `cover-grid-3x4.png` | Instagram profile grid (centre 3:4 crop) | 1080 × 1440, title inside |

**Source chain:**
1. `sims/claw-duel.ts` writes `public/claw-duel/timeline.json` (825 events).
2. `music/claw-duel/compose.py` reads it and writes `public/claw-duel/track.wav` and `music/claw-duel/output/report.json`.
3. `src/videos/claw-duel/` renders the video from the same timeline.

Plan with the full event sheet: `docs/plans/claw-duel.md`.

**What's staged:** the match is scripted (who scores when, the slips, the lip) and the claws move on the 16th grid. Nobody is at the controls; the claws move by themselves. The post says "Staged, animated to the music."

## Music

Hard techno, 150 BPM (12 frames a beat), C# Aeolian. Kick: the swoop on C#2. Every chord holds C#, so the kick always agrees. Lead: clipped sine (red) and the stab patch (blue). Groove: bouncy off-beat bass with a rolling 16th winch.

| Bars | Section | Chords |
|---|---|---|
| 1-4 | hook | C#m C#m A A |
| 5-8 | trade (hats add 16ths) | F#m F#m A A |
| 9-12 | build (bass on every off-beat, marquee flashes) | C#m C#m F#m F#m |
| 13-16 | tension (both slip on gold; bar 15 both lift together; bar 16 held breath) | A A F#m F#m |
| 17-20 | drop (win, jackpot) | C#m C#m F#m A |
| 21-24 | turn (lamps out, prizes rain back) | C#m C#m A A |

Every pitched note is a chord tone of its bar and is clipped at the chord change (the composer checks it). No two neighbouring 4-bar blocks of hook and bass are identical.

**Contrast with the last three:**
- Inside Your Engine: 138.46, G Phrygian, rumble kick.
- Crack the Code: 163.64, B Phrygian dominant, punchy kick + sub.
- Beat Race: 128.57, A Phrygian, hard 909.

This one differs from each on tempo, key and kick, and its groove is new: bouncy off-beats with call-and-answer between two leads.

**Mix (measured):** stem levels vs the kick: bass -4, red -4, blue -5, prongs -9, hats -9, mid -11, chord -8, clunk -7, clap -7, roll -9 dB.

Band balance per section (target 3/29/48/21 in 20-60/60-150/150-1k/1-5k Hz):

| Section | Balance |
|---|---|
| hook | 4/67/20/9 |
| trade | 7/60/21/12 |
| build | 4/57/27/13 |
| tension | 5/49/34/13 |
| drop | 6/63/25/6 |
| turn | 3/75/18/4 |

**60-150 Hz runs high everywhere, most in the turn (75 %).** The kick and bass sit +3 dB forward as you like, and the turn has the fewest parts (no marquee flashes, a sparse lead). Over the whole track, `analyze_audio.py` measures 26 % bass and 34 % mid. I've reported this for you to judge by ear rather than pulling it back. If the turn sounds thin or boomy on a phone, the fix is more parts there (marquee flashes on the off-beats), not a lower kick.

**I have not listened to the full track; I cannot play audio here.** The hook and the drop use the sound of the sketch you approved. Bars 5-16 and the turn are new.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | Frame 0 shows both claws, the score and the goal, and red grabs and slips in the first second; needs your watch |
| Event design | PASS | 24-bar event sheet in the plan; every sound is an event with an entity; the sim asserts the 3-2 result, scores reset to 0-0, every claw channel ends where it starts, red and blue never share a 16th, and every event is on the 16th grid |
| Clock | PASS | `check_sync.py` PASS. MP4 vs track.wav 0 ms. Per-stem p95 attack vs event frame: kick 9, bass 21, lead 25, blue 15, prongs 2, hats 2, mid 10, chord 1, clunk 3, clap 30, roll 2 ms (≤ 1 frame; the red lead was checked under its event name). Stepped the MP4 around a score (f87-105), the lip (f234-252), the first slip (f9-30), the win (f730-790) and the turn (f1010-1151): each lands on its frame. Full 4-bar stepping of every section with sound is not done |
| Loop | PASS | `check_loop.py` PASS: audio seam 0.01 of a typical step, level 0.7 dB; video seam ratio 2.0 |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | A change every 4 bars; at least 5 parts in every section; hook phrase changes every bar (stepper contours), call and answer within each bar |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | All pitched notes are chord tones, clipped at chord changes |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | finish_loop master, limiter max 3.3 dB; low-mid excess reported above |
| Visual | PASS (frames) | Endesga 32 + dither 3D, crisp UI, 3×, text 28 px from the sides, captions above y 500, watermark y 586; opens wide, zooms in, stays on both halves through the race and the drop, back out for the loop |
| Progression | PASS | trade (bar 5), build at 2-2 (bar 9), both slip on gold (bar 13), the race lift (bar 15), held breath (bar 16), win + jackpot (bar 17), reset (bar 21) |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `Claw Duel - Square Wave Lab`.

**Caption** (294 characters; `ig-caption` READY, `ig-human` 60.4 REVIEW, weakest: voice):

```
Comment red or blue: who gets 3 prizes out of this claw machine first? 👇
I made it in pixel art. Two claws share one cabinet, and every step, grab and lift is a note. Slips, a prize bouncing off the lip, then 2-2 and match point.

Staged, animated to the music.

#pixelart #techno #clawmachine
```

## Facebook

**Caption** (138 characters; 100-200 by the Facebook rule; `ig-caption` flags the hashtags in the visible window, unavoidable at this length):

```
Comment red or blue: who gets 3 prizes first in this pixel art claw machine duel? 🧸
Staged, animated to the music.

#pixelart #clawmachine
```

---

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `Claw Duel - Square Wave Lab`.

**Caption** (226 characters; `ig-caption` READY, `ig-human` 57.3 REVIEW):

```
Comment red or blue before the drop: who wins this claw machine duel? 🧸
Pixel art claws, and each move plays a note. First to 3 prizes, and it gets tense at 2-2.

Staged, animated to the music.

#pixelart #techno #clawmachine
```

---

## YouTube Shorts

**Title** (30 characters):

```
Red vs Blue: Claw Machine Duel
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`. Confirm both before posting.

**Thumbnail:** the cover, or the frame at 0:25.6 (the gold bear in the chute, RED WINS!).

---

## Before you post

- [ ] Your review and explicit go-ahead (pilot rule)
- [ ] Listen to the whole track on a phone speaker; judge the low end, most of all in the turn (bars 21-24)
- [ ] Step through 4 bars of each section frame by frame with sound on
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Red took it 3-2 with the gold bear. Kick = the gantry, melody = the claws (red lead, blue answers; where the claw is over the pile is the note), clap = a prize in the chute, clunk = the lip.`
- [ ] Turn on auto-captions where offered
- [ ] After 48 hours, note saves, shares and replays in the README row
