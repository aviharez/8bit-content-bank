# Plan: Red vs Blue: Top Battle (Beat Wars pillar)

Slug `top-battle`, composition `TopBattle` (cover `TopBattleCover`), Remotion folder `top-battle`.

**Status: v2 built, awaiting owner review (2026-12-11).**
- v1 (24 bars, 44.8 s) was rejected on 2026-12-10 ("jelek banget"). The owner gave two reasons: the viewer was never told what each side is good at, and the fight did not look natural. The tops bounced in and out on one fixed axis and clashed on every beat like a metronome, and the finish was especially stiff.
- A 10-bar motion sketch (silent) was approved on 2026-12-11. v2 keeps that motion and adds two bars for the loop.
- Owner's call: Red wins.

## Brief

- **Idea:** two wooden spinning tops in a steel dish on a wooden table. Red = ATTACK (DASH: a flame charge that hits hard). Blue = DEFENSE (SHIELD: a glowing steel ring that bounces hits away). Last one spinning wins.
- **Hook (first 2 s):** `RED = ATTACK / DASH: HITS HARD`. Red charges on beat 4 and smashes a wooden block out of the dish.
- **Stakes:** two spin meters (RED, BLUE). From bar 3 they drop on clashes, wall hits and skills.
- **Payoff that changes the world:** the shield breaks (bar 7) and Blue goes down for good. It wobbles wider with its rim tapping the floor, tips over, rolls a circle and stops. Red spins on, glowing: `RED WINS!`.
- **Loop:** bars 11-12. Blue is lifted out, Red glides back to its start, block 1 drops in, the camera returns to the opening shot, and Red's card comes back.

## Story by section (12 bars, 128.57 BPM, 22.4 s)

| Bars | Section | What happens | Chords |
| --- | --- | --- | --- |
| 1-2 | intro | Red's DASH smashes block 1 out (b3). Blue drops in (b4), block 2 drops onto the rim (b5), slides and bounces off the shield (b7) | Cm Fm |
| 3-6 | fight | Curving paths pulled by the bowl. Clashes at varied angles and wall ricochets; a hit on most beats, a few rests. Red's DASH bounces off the shield (b16) | Cm Ab Fm Gm |
| 7-8 | knockout | DASH breaks the shield (b24). Blue hits the wall (b25), its rim taps the floor b26-29, it falls (b30) | Cm Ab |
| 9-10 | win | Blue rolls a circle on its side and stops (b32.5). Red glows in the centre: RED WINS | Cm Ab |
| 11-12 | reset | Blue is lifted out (b41-43.5), Red glides to its start, block 1 drops in (b46), meters refill, Red's card returns | Fm Gm |

## Event sheet (every sound has a picture)

- **kick** (kick_909 driven, tuned to C2): the 16 rim lamps flash on every beat. Blue's landing (b4) and the block landings (b5, b46) fall on beats.
- **bass** (target bass, chord root on the off-beats; 8ths, then 8th+16th in the fight and win, rolling 16ths in the knockout): the two floor rings pulse in turn.
- **red** (target lead C4-G5) / **blue** (target stab, an octave up): the waist band of the top that plays flashes, with sparks at its spike. Red alone in bar 1, Blue alone in bar 2, then call and answer. Blue's last two notes fade in bar 8. **red2**: a chord tone under Red's hook from bar 9.
- **clap + spark** (saw dyad, the chord's 3rd and 5th): a clash.
- **hats** (metal_hat on C): a top hitting the wall (only on chords that hold a C).
- **dash** (saw root in octaves) + clap: each DASH hit (b3, b16, b24).
- **gate** (electronic_snare tuned to the chord): the shield blocks (b7, b16) or shatters (b24).
- **roll** (electronic_snare tuned to the chord): Blue's rim taps (b26-30).
- **glow** (held saw root in octaves): Red's victory ring, b32.5-41.

## Sound vs the last three

| Video | Tempo | Key | Kick | Lead | Groove |
| --- | --- | --- | --- | --- | --- |
| Claw Duel | 150 | F# minor | 909 | clipped sine call/answer | chaser 8ths |
| Sewing machine | 150 | D Aeolian | swoop | clipped sine | rolling 16th acid |
| Four-stroke | 138.46 | G Phrygian | driven 909 rumble | clipped-sine riser | industrial |
| **Top battle** | **128.57** | **C Aeolian** | **hard 909 on C** | **clipped-sine call/answer** | **bouncy off-beat** |

## Mechanics note

Staged: every path, hit, wobble and meter step is authored in `sims/top-battle.ts`. This is not a top simulation.
