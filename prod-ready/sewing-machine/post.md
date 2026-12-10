# How a Sewing Machine Ties a Knot — approved

Series: How Things Work · Channel: Square Wave Lab (`@squarewavelab`) · built under the entertainment rules (`docs/creative-direction.md`, `docs/quality-gates.md`), adapted from `gemini-storyboard/sewing-machine.txt`.

## As a stranger sees it (reviewer questions)

- **What is happening after 3 seconds?** A cream sewing machine with its lower chamber cut open, standing on a wooden sewing table in front of a plank wall, seen from a 3/4 angle, titled `HOW IT TIES A KNOT`, with `SPEED 150 SPM` and `SLOW-MO 4x`. Right on frame 0 a steel needle plunges through red two-layer fabric carrying thick bright cyan thread down from the spool, tension disc and take-up lever; a spinning silver rotary hook with a red-white tip catches the cyan loop and sweeps it cleanly around a glowing golden-orange bobbin suspended in an empty dark air gap.
- **Why stay?** You immediately see the floating-bobbin mystery—how does a continuous thread wrap 360° completely around a spool without hitting an axle? Wordless arrows guide the first two slow stitches, bars 3–4 call out `THE BOBBIN FLOATS`, and then the machine climbs through doublings (`150 → 300 → 600 → 1,200 SPM`) as the camera pulls back to reveal the completed cyan-and-orange lockstitch seam marching left across the cloth and the casing heating up.
- **What happens at the payoff?** After a dramatic 1-beat pre-drop hold on bar 14 beat 4 (needle poised high, tension disc sparking), bar 15 (`0:22.4`) swings to a wider 3/4 view at `MAX SPEED 1,200 SPM`: the rotary hook ignites into a glowing cyan-gold halo around the blazing orange bobbin, and the lockstitch transforms into a luminous neon cyan-and-crimson zig-zag diamond embroidery seam streaming across the fabric. Bars 19–20 cool smoothly back to `150 SPM` and glide into frame 0's plunge.
- **Which machine is which part?**
  - **Kick (swoop)** = needle plunge & slow-mo stitch phases (plunge / catch / cross / lock).
  - **Acid bass** = the 8 illuminated teeth on the rotary drive gear behind the hook (filter cutoff opens with SPM).
  - **Lead (clipped sine, D4 and up in the slow bars) + Harmony (clipped sine)** = glowing pulse bead racing along the cyan upper thread loop as it wraps 360° around the floating bobbin.
  - **Clap** = crimson take-up lever snapping upward and knot-lock spark inside the cloth (beats 2 & 4).
  - **Stab triads** = completed stitches flashing along the seam & floating bobbin core pulse.
  - **Hats (`metal_hat`)** = serrated steel feed dogs stepping the fabric; **Open hat** = rotary hook tip glint on off-beats.
  - **Snare roll** = tension disc sparks during the 1,200 SPM climb (bars 13–14).
  - **Pad** = motor housing thermal glow warming from steel to forge amber.
- **Would you replay it?** NOT VERIFIED: owner watch & listen required. Seamless loop verified numerically (`check_loop.py` PASS).

## Files

| File | Use | Spec |
|---|---|---|
| `sewing-machine.mp4` | The video, same file on every platform | 1080 × 1920, 30 fps, 32.0 s (20 bars at 150 BPM), H.264 + AAC, -13.6 LUFS (phone loudness -15.5 LUFS above 200 Hz), peak -3.03 dBFS |
| `cover-9x16.png` | Reel / TikTok cover | 1080 × 1920, drop frame (`f=723`): `MAX SPEED 1,200 SPM`, neon zig-zag embroidery + cyan halo around floating orange bobbin |
| `cover-grid-3x4.png` | Instagram profile grid (centre 3:4 crop) | 1080 × 1440, title, readouts, neon seam and floating bobbin cleanly inside |

**Source chain:**
1. `sims/sewing-machine.ts` writes `public/sewing-machine/timeline.json` (960 frames, 76 stitches, 872 events).
2. `music/sewing-machine/compose.py` reads it and writes `public/sewing-machine/track.wav` and `music/sewing-machine/output/report.json`.
3. `src/videos/sewing-machine/` renders the video and cover from the same timeline.

Plan: `docs/plans/sewing-machine.md`.

**What's staged:**
- **Accurate:** rotary-hook 2:1 rotation ratio, cyan upper loop wrapping 360° around a cradle-supported ("floating") bobbin, take-up lever pull, and feed-dog fabric advance.
- **Honest numbers:** the animation runs at a fixed `SLOW-MO 4x` relative to the displayed SPM (`150 → 300 → 600 → 1,200 SPM`), climbing by powers of 2 so every stitch lands on the exact 150 BPM grid.
- **For the payoff:** at `MAX 1,200 SPM` the seam transforms into a glowing neon zig-zag embroidery pattern and the rotary hook casts a cyan halo.

The post states "Animated to the music."

## Music

Hard techno, acid-sync flavour: **150 BPM** (12 frames/beat, 16th = exact 3 frames), **D Aeolian**, 20 bars (32.0 s).

| Bars | Section | Chords | Hook | Balance (20-60 / 60-150 / 150-1k / 1-5k Hz) |
|---|---|---|---|---|
| 1–4 | `slow` (150 SPM) | `Dm Dm Bb C` | A / A' | 1 / 55 / 33 / 11 |
| 5–8 | `double` (300 SPM) | `Dm Bb F C` | B | 3 / 61 / 26 / 10 |
| 9–12 | `fast` (600 SPM) | `Gm Bb Dm Am` | C | 3 / 51 / 35 / 11 |
| 13–14 | `climb` (1,200 SPM) | `Bb C` | C-rise | 1 / 38 / 45 / 17 |
| 15–18 | `drop` (MAX 1,200 SPM) | `Dm Bb C Am` | D | 1 / 37 / 43 / 18 |
| 19–20 | `turn` (150 SPM) | `Bb C` | A-turn | 2 / 56 / 33 / 9 |

**Contrast vs last three releases:**
- Inside Your Engine: 138.46 BPM, G Phrygian, driven `kick_909` rumble, clipped-sine riser.
- Crack the Code: 163.64 BPM, B Phrygian dominant, punchy kick + sub, clipped-sine digit arp.
- Red vs Blue: 128.57 BPM, A Phrygian, hard `kick_909` (D2), clipped-sine call/answer.
- **Here:** 150 BPM, D Aeolian, **swoop kick** (D2/C2 chord tones), rolling 16th **`acid_bass`** (cutoff 520 → 2,550 Hz), clipped-sine lead + clipped-sine harmony (the `sync_lead` of v1 was swapped out: the owner found it felt bad on Beat Race). Differs from the last three on tempo, key, kick, bass and groove; the lead stays in the clipped-sine family on purpose.

**Measured checks:**
- `analyze_audio.py` (v2): all bands agree on **150 BPM** (`75.0` half-time across full, kick, hat). Sub / bass / mid / presence / air = `3.2 / 18.1 / 38.5 / 13.1 / 24.5 %`. Its key estimate (F# major) is a detector bias on the short distorted acid notes: per-stem FFT puts bass at D2 (73 Hz), lead D5/F5, pad D3, kick landing on D.
- `analyze_swoop.py` (v2): pitch swoops `193 → 169 → 125 → 108 → 84 → 76 Hz` onto D2, level steady within 3 dB.
- `finish_loop`: `-13.5 LUFS`, phone loudness `-15.5 LUFS`, peak `-3.03 dBFS`, limiter max `3.9 dB`, `0.5%` over 3 dB.
- Stems vs kick: bass -5.5, lead -4.0, harm -6.5, stab -4.5, pad -6.0, clap -7.0 dB (kick ~4 dB over the lead).
- Band balance (20-60 / 60-150 / 150-1k / 1-5k %): slow 1/55/33/11, double 3/61/26/10, fast 3/51/35/11, climb 1/38/45/17, drop 1/37/43/18, turn 2/56/33/9. The 60-150 Hz share runs well over the 29 % target in bars 1-12 because the kick and acid bass sit forward; left for the owner to judge by ear.
- **Audio has NOT been listened to by the agent (no audio playback in this environment).** Owner listening is required before approval.

## Quality gates

| Gate | Result | Evidence |
|---|---|---|
| Concept | NOT VERIFIED | v2 stills checked against key-lock: wooden table + plank wall, 3/4 camera, machine head/needle/spool/take-up in frame, thick cyan loop clearly wraps the bobbin, neon zig-zag seam visible on the drop; needs owner watch |
| Event design | PASS | Full 20-bar event sheet in `docs/plans/sewing-machine.md`; 872 timeline events mapped 1:1 to visible parts |
| Clock | PASS | `check_sync.py sewing-machine` PASS on the v2 render (p95: lead 6 ms, stab 8 ms, pad 31 ms; all within 1 frame). Not stepped through frame by frame with sound by a person |
| Determinism | PASS | Fixed seed (`4207`), exact integer 16ths (3 frames), frame-pure Remotion renderer |
| Arrangement | PASS (numbers) / NOT VERIFIED (listening) | 6 distinct sections (bars 1, 5, 9, 13, 15, 19), unique hook per bar, 7–10 simultaneous parts |
| Harmony | PASS (numbers) / NOT VERIFIED (listening) | `check_harmony()` verified 100% of pitched notes are D Aeolian chord tones clipped before bar lines |
| Mix | PASS (numbers) / NOT VERIFIED (listening) | `finish_loop` at `-15.5` phone LUFS, drop balance `1/37/43/18`, max GR 3.9 dB; needs owner phone-speaker listen |
| Visual | PASS (stills) / NOT VERIFIED (full playback) | Endesga 32 + Bayer dither 3D, crisp 3× HUD, zero HUD overlap, safe area respected, watermark at `y=606`; needs owner motion watch |
| Progression | PASS | 150 → 300 → 600 → 1,200 SPM + camera pull-backs + pre-drop hold + neon zig-zag embroidery drop + smooth reset |
| Loop | PASS | `check_loop.py sewing-machine` PASS: audio seam `0.0`, level diff `-1.2 dB`; video seam ratio `1.88` (v2) |
| Build | PASS | Fresh `scripts/build.sh sewing-machine SewingMachine` + synced audio remux, ESLint & `tsc --noEmit` clean |
| Packaging | PASS | MP4, `cover-9x16.png`, `cover-grid-3x4.png`, `post.md`, plan, sim, timeline, composer, WAV, report |
| Originality | PASS | Original composition with Audio as Code synths; 3D cutaway scene built in code |
| Release | PASS | Owner approved 2026-12-10 ("oke approve") |

---

## Instagram Reels

**Cover:** `cover-9x16.png`. **Audio name:** `How It Ties a Knot - Square Wave Lab`.

**Caption** (346 characters; `ig-caption` / `ig-human` not installed locally — lint before posting):

```
Wait—if the blue thread wraps 360° all the way around that orange bobbin, what is holding the bobbin up? 👀

I slowed a sewing machine down 4x so you can watch one full lockstitch form: needle plunges, hook catches the loop, wraps it clean around the floating spool, and snaps tight at 1,200 stitches a minute.

Animated to the music.

#pixelart #techno #sewingmachine
```

## Facebook

**Caption** (174 characters, 100-200 with at most 3 hashtags, the owner's Facebook rule):

```
Wait, how does the blue thread loop all the way around that bobbin? 👀 One stitch of a sewing machine, slowed down 4x. Animated to the music.

#pixelart #techno #sewingmachine
```

---

## TikTok

**Cover:** `cover-9x16.png`. **Sound name:** `How It Ties a Knot - Square Wave Lab`.

**Caption** (312 characters; `ig-caption` / `ig-human` not installed locally — lint before posting):

```
How does the blue thread wrap 360° around the orange bobbin without hitting an axle? 👀

Watch one lockstitch at 4x slow-mo: needle drops a loop, rotary hook sweeps it clean around the floating bobbin, then ramps to 1,200 stitches a minute.

Animated to the music.

#pixelart #techno #sewingmachine
```

---

## YouTube Shorts

**Title** (35 characters):

```
How a Sewing Machine Ties a Knot 🧵
```

**Description:** the Instagram caption above. **Category:** Entertainment (`categoryId` "24") if the integration accepts it; `madeForKids: false`. Confirm both before posting.

**Thumbnail:** `cover-9x16.png` (`f=723`, drop at `MAX SPEED 1,200 SPM`).

---

## Before you post

- [x] Owner approval (2026-12-10)
- [ ] Listen to the whole track on a phone speaker (check acid bass & lead balance)
- [ ] Step through 4 bars of each section with sound on
- [ ] Run `ig-caption` / `ig-human` linter on the captions if available
- [ ] Same day on all platforms
- [ ] Pin a first comment: `Why doesn't the orange bobbin fall out? It sits inside a loose circular cradle with a tiny clearance gap—just enough room for the upper thread to slip cleanly past on every stitch. Kick = needle/stitch phases, acid bass = drive gear teeth, lead = the blue thread loop.`
- [ ] Turn on auto-captions where offered
- [ ] After 48 hours, note saves, shares and replays in the README row
