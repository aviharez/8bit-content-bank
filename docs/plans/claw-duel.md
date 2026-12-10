# Plan: Red vs Blue: Claw Duel (Beat Wars pillar)

Slug `claw-duel`, composition `ClawDuel` (cover `ClawDuelCover`), Remotion folder `claw-duel`.
Status: **approved** by the owner 2026-12-11 (built 2026-12-10; look and music sketch approved). `prod-ready/claw-duel/`.
Owner notes on the look: the first framing was too tight and the room too plain. Now it is a lit arcade: a neon PRIZE ZONE
sign, neighbour cabinets with glowing screens, ceiling spots throwing pools on the carpet. No visible light-cone
beams. **Camera:** open on the wide shot (whole cabinet in the room), zoom in to the close framing over the first
bars, and zoom back out in the turn so the last frame meets the first (the loop). The full event sheet and
the music sketch come after the owner approves the look.

## Brief

- **Idea:** a twin claw cabinet in a dark arcade, red half and blue half, glass divider in the middle. Both claws play
  at once. First to drop 3 prizes down its chute wins.
- **Hook (first 2 s):** title `RED vs BLUE / FIRST TO 3 PRIZES`. On frame 0 the red claw drops onto the pile on the
  kick and closes on a bear. Then it slips: the bear falls back, clunk. Stakes and failure in one second.
- **Why it works:** everyone knows the feeling of a prize slipping out of a claw. Fail vs success is visible without
  text (Key Lock's lesson). It is a mechanism you can see (gantry, cable, three prongs), not an abstract race.
- **Stakes (HUD and set):** the three score lamps per side on the marquee, plus the HUD title. At most one plain
  readout if needed (`RED 1 · 2 BLUE`).
- **Payoff:** on the drop the **red** claw lands the last prize (Blue won Beat Race, so it's Red's turn). Its marquee
  floods, the prize door flips, and a jackpot starts: each drop bar the red claw auto-grabs one more prize into the
  chute (counter `JACKPOT x1..x4`, every bar changes the world). The blue half dims.
- **Turn / loop:** the lights reset, both claws ride home to the back corner, a coin drops into each slot, and the
  first frame starts again.
- **Mechanic is staged** (authored grabs and slips, seeded pile). The post says so.

## Clock

**150 BPM at 30 fps: 12 frames a beat, and a 16th is exactly 3 frames**, so every 16th sits on a whole frame.
24 bars = 96 beats = 1152 frames = 38.4 s.

## Story outline (score per bar range; the full event sheet follows the look approval)

| Bars | Section | What happens | Score R-B |
|---|---|---|---|
| 1-4 | hook | red drops and slips (clunk); blue grabs a capsule and scores | 0-1 |
| 5-8 | trade | red scores a bear; blue's prize hits the chute lip and bounces back | 1-1 |
| 9-12 | build | both score, one after the other: match point for both | 2-2 |
| 13-16 | tension | both go for the gold prizes and slip; bar 15 both land and lift together (a race); bar 16 held breath: blue's capsule hits the lip, red lets go on the last 16th | 2-2 |
| 17-20 | drop | RED drops it in: lamps full, jackpot, one more prize per bar | 3-2 |
| 21-24 | turn | reset, claws home, coins in; leads into bar 1 | - |

Rough mapping, to be fixed in the event sheet: kick = the gantry's step motor (each beat the claws step and the
hub lamp pulses), and on drop beats the claw drop itself. Hook = the claw's path over the pile (position = note;
red calls in the first half of each bar, blue answers in the second). Stab = prongs closing. Clap = prize into the
chute. A falling "clunk" figure = a slip. Bass = the cable winch.

## Sound vs the last three videos (proposed)

| Video | BPM | Key | Kick | Lead | Groove / bass |
|---|---|---|---|---|---|
| Inside Your Engine | 138.46 | G Phrygian | rumble kick | clipped-sine riser | half-time to four-on-the-floor, industrial |
| Crack the Code | 163.64 | B Phrygian dominant | short punchy kick + sub | clipped-sine digit arpeggio | straight 16th clicks, 8th bass |
| Beat Race | 128.57 | A Phrygian | hard kick_909, D2 | clipped-sine call / answer | galloping bass |
| **Claw Duel** | **150** | **C# Aeolian** | **swoop (it is the claw dropping)** | **clipped-sine call (red) / stab answer (blue), notes from the claw's path** | **bouncy off-beat groove, rolling 16th winch bass with chromatic pickups** |

It differs from each of the three on tempo, key and kick, and stays in the target-sound family (clipped sine, target
bass, octave saw mids) as the owner asked after Beat Race v1.

## Music sketch (2026-12-10, awaiting the owner's ear)

`music/claw-duel/sketch.py` writes `music/claw-duel/output/sketch.wav` (12.8 s): the video's bars 1-4 (hook), then
bars 17-20 (drop), with scripted notes and no sim. The playable rule it tests:
- Each bar one claw is the **stepper** and the other the **dropper**, and they swap every bar. The stepper walks
  over the pile on 8ths (beats 1-3, the call) and stops on the "and" of 3. The dropper lands on beat 1 (kick),
  closes on the "a" of 1 (prong stab), and the winch lifts on 16ths (bass). It carries back on beat 4 (16ths, the
  answer) and lets go; the prize lands in the chute on the next downbeat (clap). A slip is a falling 3-note stab,
  an empty, quieter carry, and no clap.
- Red is the lead patch, Blue the stab patch an octave up, and they never share a 16th. The hook contour changes
  every bar: A rising, A' higher top, B falling, A'' reaching the top.
- In the drop, red's jackpot is one grab per bar: 16th steps, a drop on beat 3, a carry, and a chord stab on each
  landing. The bass rolls 16ths (the winch running), the mids flash the red marquee on the off-beats, and the hats
  add 16ths.
- Chords (every one holds C#, so the C#2 swoop always agrees): C#m C#m A A | C#m C#m F#m A.

## Event sheet (full build, 24 bars; the sim writes exactly this)

**Roles.** Red is the dropper in odd bars and Blue in even bars; the other claw is the stepper. Stepper: 8th steps on
0, .5, 1, 1.5, 2 (call; position on the gantry = note: idx 0 is over the chute, idx 5 is by the divider), a stop on
2.5 (held), then the descent from beat 3 lands on the next downbeat. Dropper: lands on 0 (kick), the prongs close on
.75 (grab stab), the winch lifts on 1-1.75 (bass 16ths), it carries back on 3, 3.25, 3.5 (answer, 16ths) and lets
go on 3.75. The prize lands on the next downbeat: in the chute (clap, a score lamp, the door flap), on the lip (two
clunks, and it bounces back home), or never (slip: three falling stab notes on 1.5-2; whiff: a low, soft grab and an
empty claw).

| Bar | Chord | Red | Blue | Score after |
|---|---|---|---|---|
| 1 | C#m | drops on the yellow bear on frame 0, slips | steps (call) | 0-0 |
| 2 | C#m | steps | drops on a cyan capsule, scores | 0-1 (bar 3) |
| 3 | A | drops, scores a pink bear | steps | 1-1 (bar 4) |
| 4 | A | steps | drops, slips | |
| 5 | F#m | drops, the capsule hits the lip and bounces back | steps | |
| 6 | F#m | steps | drops, scores | 1-2 (bar 7) |
| 7 | A | drops, slips | steps | |
| 8 | A | steps | drops, whiffs | |
| 9 | C#m | drops on the same capsule as bar 5, scores | steps | 2-2 (bar 10) |
| 10 | C#m | steps | drops, slips (match point) | |
| 11 | F#m | whiffs (match point) | steps | |
| 12 | F#m | steps to the golden bear | drops, lip | |
| 13 | A | drops, slips | steps to the golden capsule | |
| 14 | A | steps to the golden bear | drops on the golden capsule, slips; shuffles back over it on 16ths (answer) and drops again | |
| 15 | F#m | lands on the golden bear with blue (one kick); grabs; lifts on the 8ths (lead); carries on the 8ths of beat 4 | lands on the golden capsule; grabs; lifts on the 16ths between (stab answers); carries on the 16ths between, stops short over the lip | |
| 16 | F#m | held breath: no kick, no bass; it hangs over the chute, trembling on a 16th snare roll (held whine); the prongs creep open, it lets go on the last 16th | hangs and trembles (held stab); the capsule slips out on the "and" of 2 (three falling notes), CLUNK on the lip, bounces home | |
| 17 | C#m | **lands: RED WINS 3-2** (clap + chord stab); jackpot: 16th steps, drop on 3, carry | drifts home, its half goes dark | 3-2 |
| 18-20 | C#m F#m A | one jackpot prize lands per downbeat (`JACKPOT x1..x3`); the fourth is the yellow bear from bar 1 | dim | |
| 21 | C#m | `JACKPOT x4` lands; red steps to its park spot | wakes (answer) | |
| 22 | C#m | its lamps go out on 8ths (notes); the taken prizes rain back into the piles on 16ths (hats); a coin into each slot on 3 and 3.5 (clap) | its lamps go out | 0-0 |
| 23 | A | answers | steps (call) | |
| 24 | A | steps to the yellow bear, drops into bar 1 | answers, back to the chute | |

**Other parts.** Kick: every beat except bar 16; the yellow marquee strips flash and both claws jolt (the gantry's
ka-chunk), and on a dropper's downbeat it is the landing. Bass: the claws bob on their cables on the off-beats
(0.5, 2.5, 3.5), with the winch 16ths; in bars 9-15 straight 8ths; in the drop rolling 16ths (red's winch). Hats: the
chaser dots on the cabinet's kick plate step on the off-beat 8ths, with quiet 16ths in bars 5-15 and the drop.
Mids: the glass boxes glow with the chord (held, 2 bars), and in bars 9-12 and the drop the marquees flash on the
off-beats. Camera: wide on frame 0, close by bar 3, the close shot holds both halves through the race and the drop (owner, 2026-12-10: no push in on red alone, blue must not stand still),
and wide again by the last frame.
