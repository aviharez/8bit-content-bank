# Plan: Your Engine Explodes 200x a Second (one cylinder, then four, then redline)

Slug `four-stroke`, composition `FourStroke` (cover `FourStrokeCover`), series **How Things Work**.
Status: **full 16-bar build** (2026-12-08), awaiting the owner's review. Sketch v2 (bars 1-8) approved the same day.

History: v1 (2026-12-05: a hot rod at night, the camera into its inline-4, all four pistons at once with a
SUCK/SQUEEZE/BANG/BLOW legend stepping every 8th) was rejected ("jelek banget") and deleted: the cone flames looked
like funnels, and nothing showed what goes in, what explodes, or why it moves. This version starts from a storyboard
the owner brought (Gemini, from the channel's YouTube numbers) that fixes exactly that: **one cylinder, slowly, four
colours, then stack four**. Adapted to the house rules (below).

## The one sentence the viewer takes away

Each cylinder sucks in air and fuel, squeezes it, blows it up and pushes the smoke out, and four of them taking turns
(1-3-4-2) make the engine's beat.

## Changes to the Gemini storyboard

| Storyboard | Here | Why |
|---|---|---|
| "Sound on: 1 engine = 1 beat", title "How a Car Engine Plays a Beat" | Title panel `INSIDE YOUR ENGINE`; post title about the engine (200 booms a second) | Owner: the story is the subject itself, not "X is the kick"; no "every X is a note" captions |
| Screen shake on every bang | No shake; the bang is a spark flash + fireball | Rejected before ("no shake on every kick") |
| Tempo climbs with the RPM | One tempo; the RPM climbs by subdivision: a stroke per 2 beats, per beat, per 8th, per 16th | One grid, clean loop; the climb is real doubling of the engine speed |
| Chiptune | Hard techno, its own flavour (below), clipped-sine lead family | Channel sound |
| RPM bar 1,000 to 6,000 | RPM readout 800 -> 1,600 -> 3,200 -> 6,400 with a fixed `SLOW-MO 23x` tag | Honest: the picture is always exactly 23x slower than the engine it labels |
| 28 s | 16 bars at 138.46 BPM = 27.7 s | Whole bars, loop on the grid |
| Labels on parts | None; colours only: blue = air + fuel, yellow = squeezed, red/orange = fire, grey = smoke | Kept, as Gemini says |

## Clock

**138.46 BPM (1800/13) at 30 fps: 13 frames a beat.** 16 bars = 64 beats = 832 frames = **27.7 s**. A 16th is
3.25 frames: audio on the exact beat grid, picture on the nearest frame (max half a frame off).

The crank turns at a constant speed inside each section, so every stroke starts on the grid:

| Bars | Stroke length | Engine (labelled) | Real equivalent at 23.1x slow-mo |
|---|---|---|---|
| 1-4 | 2 beats | one cylinder, idle | 800 RPM |
| 5-8 | 1 beat | four cylinders | 1,600 RPM |
| 9-10 | 8th | rev up | 3,200 RPM |
| 11-14 | 16th | redline | 6,400 RPM (213 booms a second over 4 cylinders: the title) |
| 15-16 | back to 2 beats | gear change, back to cylinder 1 | 800 RPM |

## Entities, actions, sounds

| Entity | Visible action | Sound (bus) |
|---|---|---|
| A stroke starting (piston at a dead centre) | spark flash (BOOM), exhaust valve snaps open (PUSH), intake valve snaps open (PULL), intake slams shut (SQUEEZE) | **Kick**: rumble kick (`kick_909` driven, tuned to G) |
| Fireball in a cylinder (BOOM) | spark, orange fireball fills the chamber and shoves the piston down; it pulses on the off-beats | **Chord stab** (cylinder 1 only, held while it glows) + **pulse** (mid saws octave dyad) on its off-beat pulses |
| Inner cylinders 2 and 3 firing | the same fireball | **Clap** with the kick (the firing order 1-3-4-2 puts them on beats 2 and 4) |
| Air + fuel blobs (blue) entering cylinder 1 (PULL) | each blob pops through the intake valve | **Lead**, rising chord tones (the call) |
| The charge being squeezed (SQUEEZE) | the blobs pack tighter and step from blue to yellow on 16ths | **Lead** 16ths, still rising |
| Smoke blobs (grey) leaving cylinder 1 (PUSH) | each blob leaves through the exhaust valve | **Lead**, falling (the answer) |
| Smoke puff at an exhaust pipe's end | a grey puff | **Hats** (`open_hat`, the off-beat in bars 5-8) |
| Cylinder 1's crank pulley (8 timing bolts) | one bolt passes the fixed pointer every quarter stroke and lights (8ths in bars 1-4, 16ths in 5-8) | **Rolling bass** (clipped sine, octave up on odd bolts, notes 60 % long so each is a hit) |
| Exhaust stacks | glow hot while the engine runs, hotter with four cylinders | **Pad** (mid saws triad, held per bar) |
| The same gas blobs | as the lead | **Harmony** voice two chord tones under the lead |

## Sound vs the last three videos

| Video | BPM | Key | Kick | Lead | Groove / bass |
|---|---|---|---|---|---|
| Crack the Code | 163.64 | B Phrygian dominant | short punchy kick + separate sub | clipped-sine digit arpeggio | straight 16th clicks, 8th bass |
| Beat Race | 128.57 | A Phrygian | hard kick_909 tuned D2 | clipped-sine call / answer | galloping clipped-sine bass |
| The Beat Factory | 150 | F Aeolian | swoop | clipped sine on two arms | driving acid 16ths |
| **Engine** | **138.46** | **G Phrygian** | **rumble kick** (kick + off-beat rumble bass) | **clipped-sine riser: up on intake/squeeze, down on exhaust** | **half-time to four-on-the-floor to off-beat bass: built by the firing order; industrial** |

Differs from each on tempo, key and kick (and groove).

## Section plan (full video)

Key **G Phrygian** (G Ab Bb C D Eb F). One chord a bar.

| Bars | Section | Picture | Chords | Hook | Change |
|---|---|---|---|---|---|
| 1-4 | One cylinder | close-up cutaway of cylinder 1, each stroke held 2 beats with its arrow; two full cycles | Gm Gm Ab Ab | A (riser), A' on Ab | frame 0 is a BOOM |
| 5-8 | Four cylinders | the rest of the block cuts open, the camera pulls back to all four; firing order 1-3-4-2 lights up above them | Eb Cm Bb Ab | B: the riser squeezed into one bar | kick four-on-the-floor, clap 2 & 4 |
| 9-10 | Rev up | RPM 3,200: a stroke per 8th | Gm Ab | C | bass on every off-beat |
| 11-12 | Redline climb | RPM 6,400: per 16th, the block glows hotter, snare roll | Eb Ab | C' | roll |
| 13-14 | Redline drop (payoff) | `RPM REDLINE`: every exhaust stroke shoots a flame out of its stack (firing order), the block glows orange-hot; camera cut on the downbeat. No car: only the mechanism | Gm Ab | D | the world changes |
| 15-16 | Gear change | RPM falls to 800 (a pitch drop), camera dives back into cylinder 1, which lands on the BOOM of frame 0 | Cm Ab | A answer | loop |

Payoff chosen after the sketch approval: flames + red-hot block, no car (the owner's notes: show only the mechanism; the payoff needs a visible cause, here the RPM climb of bars 9-12).

## Visible events, bars 1-8 (the sketch)

- **Bars 1-2 (Gm):** b1 spark + fireball, kick, stab, `BOOM`; off-beats 1&, 2& fireball pulses (bass). b3 exhaust snaps open (kick), `PUSH`; 4 smoke blobs leave on 8ths (lead falling, hat at the pipe). Bar 2 b1 intake snaps open (kick), `PULL`; 4 blue blobs come in on 8ths (lead rising). b3 intake shuts (kick), `SQUEEZE`; 8 16th steps blue -> yellow (lead rising). Sub holds G.
- **Bars 3-4 (Ab):** the same cycle on Ab (A'). Bar 4 b4: the camera starts to pull back.
- **Bar 5 (Eb):** b1 cylinder 1 fires and the rest of the block cuts open; beats 2, 3, 4 cylinders 3, 4, 2 fire (kick each; clap on 3's and 2's). Every off-beat: the firing cylinder's fireball pulse (bass) + a smoke puff from the pushing one (hat).
- **Bars 5-8:** cylinder 1 (outlined) in one bar: BOOM (stab) / PUSH (2 blobs out, falling) / PULL (2 in, rising) / SQUEEZE (4 16ths rising). Cm, Bb, Ab under it. The firing-order row `1 3 4 2` lights each number as its cylinder fires. Bar 8 b4: the camera dives back toward cylinder 1 (sketch loop).

## On-screen text

`INSIDE YOUR ENGINE` (title), readouts `RPM 800` and `SLOW-MO 23x`. No stroke words (owner, 2026-12-08: "BOOM PUSH PULL
SQUEEZE" read as meaningless). Bars 1-4: one wordless pixel arrow per stroke shows what moves: blue down the
intake (PULL), yellow up beside the piston (SQUEEZE), orange down beside the piston (BOOM), grey up out of the stack (PUSH). Bars 5-8: `4 CYLINDERS TAKE TURNS` and the `1 3 4 2` row. Watermark.

## Next steps

1. ~~Sketch review~~ (approved 2026-12-08).
2. ~~Payoff~~ (flames + red-hot block).
3. ~~Full build~~: `prod-ready/four-stroke/` (gates in its `post.md`).
4. Owner reviews the full video; no posting before an explicit go-ahead.
