# Plan: How a Sewing Machine Ties a Knot (floating bobbin cutaway, 150 → 1,200 SPM)

Slug `sewing-machine`, composition `SewingMachine` (cover `SewingMachineCover`), series **How Things Work**.
Status: **full 20-bar build** (2026-12-08); **v2 (2026-12-10)**: wooden sewing table + plank wall, cream housing with red cut edges, red cloth, thicker threads, 3/4 camera that shows the whole head (needle, take-up, tension disc, spool), bigger neon seam on the drop, clipped-sine lead instead of `sync_lead`. Approved by the owner 2026-12-10.

## The one sentence the viewer takes away

A needle drops a loop of blue thread under the cloth, a spinning hook sweeps it 360° completely around a floating orange bobbin to tie a lockstitch, and at 1,200 stitches a minute the machine weaves a glowing neon seam.

## Changes to the Gemini storyboard (`gemini-storyboard/sewing-machine.txt`)

| Storyboard | Here | Why |
|---|---|---|
| "Sound on: 1 stitch = 1 beat", captions explaining steps 1–4 | Title panel `HOW IT TIES A KNOT`; wordless pixel arrows in bars 1–2 only; colours carry the story (cyan upper thread, orange floating bobbin, silver rotary hook) | Owner rule: the story is the subject itself, never "every X is a note" or lecture captions |
| Chiptune / retro stage music | Hard techno, acid/sync flavour (below), 150 BPM D Aeolian | Channel sound, distinct from the last 3 releases |
| Tempo slows down then speeds up to 1,000 SPM | Single strict 150 BPM clock; stitch rate climbs by powers of 2: 1 stitch per 4 beats (`150 SPM`), per 2 beats (`300 SPM`), per beat (`600 SPM`), per 8th (`1,200 SPM`) at an honest fixed `SLOW-MO 4x` | One grid, exact integer 16ths (3 frames), clean loop, honest slow-mo ratio |
| 28 s | 20 bars at 150 BPM = **32.0 s** (960 frames) | Whole 4-bar / 2-bar sections, seamless loop on the grid |
| Plain straight stitch on escalation | Payoff on bars 15–18 (`MAX 1,200 SPM`): the lockstitch ignites into a glowing neon diamond/zig-zag embroidery seam across the cloth, with the spinning hook turning into a luminous cyan-gold halo | Payoff must visibly transform the world, not just move faster |

## Clock

**150 BPM at 30 fps: exactly 12 frames per beat, 6 frames per 8th, 3 frames per 16th.**
20 bars = 80 beats = 960 frames = **32.0 s**. Every 16th note lands on an exact integer frame (zero rounding drift).

| Bars (1-based) | Section | Beats per stitch | Screen speed | Real speed at `SLOW-MO 4x` | Stitches in section |
|---|---|---:|---:|---:|---:|
| 1–4 | `slow` | 4 (1 bar) | 37.5 SPM | **150 SPM** | 4 |
| 5–8 | `double` | 2 | 75 SPM | **300 SPM** | 8 |
| 9–12 | `fast` | 1 | 150 SPM | **600 SPM** | 16 |
| 13–14 | `climb` | 0.5 (8th) | 300 SPM | **1,200 SPM** | 16 |
| 15–18 | `drop` | 0.5 (8th) | 300 SPM | **1,200 SPM** (`MAX`) | 32 |
| 19–20 | `turn` | 4 (1 bar) | 37.5 SPM | **150 SPM** | 2 |

Total stitches per loop: **78** (continuous seam flowing right-to-left).

## Entities, actions, sounds

Every audible instrument is driven directly from `public/sewing-machine/timeline.json` and tied to one visible mechanical element:

| Entity | Visible action | Sound (bus) |
|---|---|---|
| **Needle & Stitch Phases** | In `slow`/`turn` (1 stitch/bar): beat 1 needle plunges through cloth, beat 2 rotary hook catches cyan loop, beat 3 loop crosses orange thread under floating bobbin, beat 4 knot snaps tight. In `double`/`fast`/`climb`/`drop`: every beat is a needle plunge (or alternating plunge + lock snap in `double`). | **Kick**: swoop kick (`music/_shared/swoop.py`), tuned to each bar's chord root |
| **Rotary Hook Drive Gear (8 teeth)** | The brass/steel drive ring behind the hook steps and lights one tooth per 16th note under the drive pinion; glows brighter as filter opens. | **Acid Bass**: `acid_bass` rolling 16th line with `accented` steps, filter cutoff opening per section (`500 → 780 → 1150 → 1650 → 2500 → 600 Hz`) |
| **Cyan Upper Thread Loop** | Glowing cyan pulse bead races 360° around the floating orange bobbin along the active thread loop, lighting the path on every note. | **Lead**: clipped sine (`target_sound.lead_track`, an octave up in `slow`/`turn`) + **Harmony** (`target_sound.lead_track` a chord tone below) |
| **Take-Up Lever & Knot Lock** | Take-up arm snaps upward and a bright yellow-white spark flashes right at the stitch point inside the cloth on beats 2 & 4. | **Clap**: `clap` on beats 2 & 4 |
| **Tension Disc / Presser Bar (Climb)** | Rapid metallic spark pulses on the tension wheel as the machine revs to 1,200 SPM (bars 13–14). | **Snare**: `electronic_snare` build roll (8ths in bar 13 → 16ths in bar 14) |
| **Completed Stitches & Bobbin Core** | Each locked knot illuminates the cloth seam and pulses the floating bobbin core (in `drop`, ignites the neon zig-zag embroidery stitch!). | **Stab**: `target_sound.stab_track` triad (3 separate buses, one per voice, on syncopated 3+3+2 / lock accents) |
| **Feed Dogs & Hook Tip** | Serrated steel feed-dog teeth step the cloth under the plate; hook tip flashes metallic silver on off-beats and 16th ticks. | **Hats**: `metal_hat` (16th ticks) + `open_hat` (off-beat 8ths from bar 5) |
| **Motor Housing Glow** | Cutaway casing core glows warmer from deep cyan to amber-gold as speed climbs. | **Pad**: `target_sound.mid_track` triad (3 separate buses, held per bar) |

## Sound vs the last three videos

| Video | BPM | Key / Mode | Kick | Bass | Lead | Groove |
|---|---|---|---|---|---|---|
| Inside Your Engine (`four-stroke`) | 138.46 | G Phrygian | driven `kick_909` rumble | clipped-sine pulley 8ths/16ths | clipped-sine riser | half-time → 4otf industrial |
| Crack the Code (`combo-lock`) | 163.64 | B Phrygian dominant | short punchy kick + sub | 8th sub bass | clipped-sine digit arp | straight 16th clicks |
| Red vs Blue (`beat-race`) | 128.57 | A Phrygian | hard `kick_909` (D2) | galloping clipped sine | clipped-sine call/answer | galloping race groove |
| **Sewing Machine** | **150** | **D Aeolian** | **swoop kick** (chord roots) | **rolling `acid_bass`** (cutoff opens with SPM) | **clipped-sine lead + harmony** | **acid-techno 16th mechanical groove (2:1 hook ratio)** |

Differs from every one of the last three releases on tempo, key/mode, kick, bass and groove; the lead stays in the clipped-sine family (the owner disliked `sync_lead` on Beat Race v1).

## Section plan & bar-by-bar event sheet (all 20 bars)

Key: **D Aeolian** (`D E F G A Bb C`). Chords: `Dm (D F A)`, `Bb (Bb D F)`, `C (C E G)`, `F (F A C)`, `Gm (G Bb D)`, `Am (A C E)`. One chord per bar; every pitched note is a chord tone and clipped before the next bar line.

| Bar | Sec | Chord | SPM | Hook Phrase | Visual & Musical Events |
|---:|---|---|---:|---|---|
| 1 | `slow` | `Dm` | 150 | **A** (call) | Close-up cutaway. Stitch #1: b1 needle plunges (kick, cyan arrow ↓); b2 hook catches cyan loop (kick + clap, curved arrow); b3 cyan loop crosses orange thread under floating bobbin (kick, gold flash); b4 take-up snaps up, knot locks (kick + clap + stab, arrow ↑). Acid bass 16ths (500 Hz) on gear teeth; the lead climbs around the loop. |
| 2 | `slow` | `Dm` | 150 | **A** (answer) | Stitch #2: same crystal-clear 4-beat anatomy, lead answers with higher turn and drop back to D; feed dogs step Stitch #1 left along the cloth. |
| 3 | `slow` | `Bb` | 150 | **A'** (lift) | Stitch #3: chord lifts to `Bb`, arrows fade out (viewer now reads the colours directly). Lead shifts up to Bb/D/F tones; bass root drops to Bb1. |
| 4 | `slow` | `C` | 150 | **A''** (turn) | Stitch #4: chord rises to `C`; camera begins gentle pull-back on b3–b4 to reveal the growing seam and upper take-up lever. |
| 5 | `double` | `Dm` | 300 | **B** (syncopated) | Speed doubles (1 stitch/2 beats). `open_hat` enters on off-beats; acid cutoff opens to 780 Hz; stabs accent every knot lock (b2 & b4). Two stitches weave smoothly per bar. |
| 6 | `double` | `Bb` | 300 | **B'** | Seam clearly marches left under presser foot; the lead plays a bouncy 3+3+2 rhythmic hook tied to rapid cyan loop sweeps. |
| 7 | `double` | `F` | 300 | **B''** | Bright `F` lift; harmony voice enters cleanly under lead, thickening texture to 7+ simultaneous parts. |
| 8 | `double` | `C` | 300 | **B'''** | Driving transition bar into `fast`; camera shifts into dynamic 3/4 cutaway angle. |
| 9 | `fast` | `Gm` | 600 | **C** (rotary 16ths) | Speed doubles (1 stitch/beat = 4 stitches/bar). Every beat is a complete pierce-wrap-lock cycle! Hook spins 2×/beat. Acid cutoff 1,150 Hz; 16th `metal_hat` on feed dogs + hook ticks. |
| 10 | `fast` | `Bb` | 600 | **C'** | Glowing cyan/gold stitch chain streams across the cloth; lead climbs a step with syncopated octave jumps. |
| 11 | `fast` | `Dm` | 600 | **C''** | Motor casing glow warms to amber; stab triads hit 3+3+2 pattern as completed knots flash down the seam. |
| 12 | `fast` | `Am` | 600 | **C'''** | Tight driving cadence setting up the 1,200 SPM climb. |
| 13 | `climb` | `Bb` | 1,200 | **C-rise** | Speed doubles to `1,200 SPM` (1 stitch per 8th!). `electronic_snare` roll enters on 8ths (tension disc sparks); acid filter opens to 1,650 Hz; camera pushes in with energy. |
| 14 | `climb` | `C` | 1,200 | **C-peak** | Snare roll accelerates to 16ths across beats 1–3; on beat 4 kick drops out for a 1-beat dramatic white-gold tension peak (needle cocked, hook charged) right before the drop! |
| 15 | `drop` | `Dm` | 1,200 | **D** (anthem) | **PAYOFF CUT!** Readout turns red-gold `MAX 1,200`. Rotary hook blazes as a luminous cyan-gold halo around the glowing floating bobbin; stitches ignite into a **neon zig-zag diamond embroidery pattern** streaming across the cloth! Wide-open acid bass (2,500 Hz), soaring Hook D + harmony, full stabs, claps, 16th hats, pad! |
| 16 | `drop` | `Bb` | 1,200 | **D'** | Neon embroidery seam pulses bright on every stab; needle hammers at 8ths while swoop kicks anchor every beat. |
| 17 | `drop` | `C` | 1,200 | **D''** | Highest melodic peak of Hook D (octave leap to high G5/E5); casing rim glows warm magenta-amber. |
| 18 | `drop` | `Am` | 1,200 | **D'''** | Triumphant final drop bar, resolving down into the cool-down turnaround. |
| 19 | `turn` | `Bb` | 150 | **A-cool** | Speed steps cleanly back to `150 SPM` (1 slow stitch/bar). Neon glow eases back to crisp workshop lighting; camera glides back toward frame 0's tight cutaway. |
| 20 | `turn` | `C` | 150 | **A-resolve** | Final slow stitch locks on beat 4; acid filter returns to 600 Hz; camera & needle state arrive exactly at frame 0's plunge for a seamless loop. |

## On-screen text & safe area

- Title panel (`y = 30`, cover `y = 86`): `HOW IT TIES A KNOT` (`p16`, yellow `#fee761` with shadow).
- Readout panel (`y = 70`, cover `y = 126`):
  - Left: `SPEED` (turns `MAX SPEED` red/gold in `drop`) → `150 SPM` / `300 SPM` / `600 SPM` / `1,200 SPM`
  - Right: `SLOW-MO` → `4x`
- Bars 1–2 only: clean wordless pixel arrows (cyan down on needle plunge, cyan curved around floating bobbin, gold up on take-up snap).
- Bars 3–4 subtle callout (above `y = 500`, safe area): `THE BOBBIN FLOATS` (only for 2 bars while the viewer stares at the empty air gap as the cyan thread passes right through it!).
- Watermark: `@squarewavelab` at `y = 586`.
