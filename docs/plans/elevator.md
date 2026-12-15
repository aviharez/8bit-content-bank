# Plan: What Stops a Falling Lift?

Slug `elevator`, composition `Elevator` (cover `ElevatorCover`), series **How Things Work**.
Status: **approved 2026-12-15** ("Ini oke. Approved"). The owner saw the sketch and said "Lanjut" (2026-12-14). The owner picked it as idea 2 of 5 ("1 lalu 2");
idea 1 (the seatbelt) was built, rejected ("jelek. Kurang menggambarkan cara kerjanya") and dropped.

## Lesson from the seatbelt (why this plan looks the way it does)

The seatbelt close-up showed a ring and a red arm swinging, but never the chain: what makes the arm swing, what it
catches, why that stops the belt. Here the whole chain is **one tall picture** (9:16 fits a lift shaft: the governor at
the top, the car in the middle, the pit at the bottom, one red rope joining them), and it is first shown **in slow
motion, one step at a time, each step held for a bar with a numbered tag and an arrow on the part that moves**. Only
after that does it play at full speed.

**What the viewer takes away:** "if the lift falls too fast, a spinning wheel at the top flings out its weights and
grabs a red rope; the rope yanks wedges up against the rails, and they squeeze the lift to a stop."

## The mechanism (as drawn; staged, simplified)

- The car hangs on **4 steel cables** from the motor at the top (real lifts use several; each one alone can hold it).
- A separate loop of **red rope** (the governor rope) runs from a wheel at the top (the **governor**) down to a pulley in
  the pit and back. One run of it is clamped to a **lever** on the car, so the rope moves with the car and spins the
  governor wheel: slow car, slow wheel.
- On the wheel sit two **weights**, held in by a spring. Spin it fast and they swing out (centrifugal force) and catch a
  stop; a **jaw** snaps shut on the red rope: the rope stops.
- The car is still falling, the rope is not: the rope pulls the car's lever **up**. The lever lifts two **wedges** at the
  bottom of the car into the narrow gap between their housing and the **rails**. The wedges jam, squeeze the rails, and
  the car stops (sparks, a short slide).
- Staged: all four cables snapping at once is (nearly) impossible in real life; the video stages it, says
  "Simplified" in the post, and the caption does not claim it as a real incident.

## Story by section (20 bars, 128.57 BPM, 37.3 s)

| Bars | Section | What happens | Music |
|---|---|---|---|
| 1-2 | Hook | wide: a glass lift on the outside of a tower at night, a passenger inside, floor lamps passing on the beat; the red rope runs beside it and the governor wheel turns. Bar 2: the 4 cables SNAP on 16ths (`CABLES 0/4`), the car drops, `FALL SPEED` jumps: title `WHAT STOPS IT?`. On beat 4 the picture freezes and rewinds (◀◀) | 909 four on the floor, acid bass, hook on the floor lamps; snaps = stabs |
| 3-4 | Slow-mo 1 | `SLOW-MO`: the same fall, slowly. Camera on the governor: the wheel spins faster each beat, the weights creep out against the spring. Tag **1 TOO FAST: WEIGHTS SWING OUT** | half-time kick; lead rises with the wheel's speed |
| 5-6 | Slow-mo 2 | the weights hit the stop (CLACK), the jaw snaps shut on the red rope; the rope's stripes stop moving. Tag **2 THE ROPE IS GRABBED** | clack + clap on the catch |
| 7-8 | Slow-mo 3 | camera slides down the rope to the car: the car still sinks, the rope holds, the lever tilts up (arrow up), the rods lift the wedges. Tag **3 THE ROPE PULLS THE LEVER UP**, then **4 THE WEDGES SQUEEZE THE RAILS**; sparks, the car stops | bass follows the lever; chord on the stop |
| 9-12 | Build | ◀◀ rewind to the top, real speed again; the car rides up to the top floor, cables creak, one strand per beat pings off (`CABLES 4/4` flickers), snare roll; bar 12 beat 4: SNAP | snare roll, lead rising, kick drops out in the last beats |
| 13-16 | Drop | full speed, wide: the fall (13), the governor trips with a CLACK and the rope stops (13 b3), the lever yanks and the wedges bite with sparks (14), the car slides and stops (15): `IT HELD!`; the passenger's lamp flicks back on (16) | full: chords on fall/trip/bite/stop, off-beat mids |
| 17-20 | Turn | hold on the held car, sparks fade; bar 19-20 ◀◀ rewind: the cables reattach, the car rises back to its first-frame floor (loop) | thinner, back to the intro texture |

Every drop bar changes the world: falls, trips, bites, stops.

## Event sheet (16th grid, beat = time authority)

- **kick** (909 hard, tuned near D): every beat a floor lamp passes the car (the car's interior light pulses); half time
  (beats 1 and 3) in the slow-mo; out in the build's last 2 beats; doubled on beat 4 in the drop.
- **bass** (acid_bass 16ths): the governor wheel's spokes passing the top (one 16th = one spoke); the cutoff opens with
  `FALL SPEED`; it stops when the jaw closes.
- **lead** (clipped sine, the hook): the white stripes on the red rope passing the jaw (one note per stripe); its notes
  go up the chord as the speed rises; in the slow-mo one note per step as each part moves.
- **stab / chord**: each cable snapping (4 on 16ths); the trip, the bite, the stop.
- **clack + clap**: the weights hitting the stop / the jaw closing / the wedges jamming.
- **hats** (metal_hat, 8ths): the shaft's warning lamps blinking at the top.
- **mids**: the tower's window lights, held per chord.
- **snare roll**: cable strands pinging off in the build.
- **sparks**: lead 16ths in bar 14 (one note per spark burst).

Loop: the rewind ends on the first frame's pose (car at floor 3 going down at the same speed, cables on, rope
moving), and the music's last bar leads into bar 1.

## Sound

**128.57 BPM at 30 fps: 14 frames a beat** (an 8th = 7 frames; 16th events at half frames are used only where
check_sync allows; hats on 8ths). **D Aeolian**; every chord holds D so the tuned kick is always a chord tone:
Dm (D F A), Bb (Bb D F), Gm (G Bb D).

Last three videos and this one (it differs from each on at least three):

| Video | Tempo | Key | Kick | Bass / groove |
|---|---|---|---|---|
| Vending Machine | 150 | G Aeolian | swoop held on G2 | off-beat rumble, industrial |
| Luggage lock | 138.46 | F Phrygian | short punchy 909 + sub | driving straight 16ths |
| Color Maze | 163.64 | A Phrygian | 909 | fast rolling 16th bass |
| **Elevator** | **128.57** | **D Aeolian** | **hard 909 on D, half time in the slow-mo** | **acid 16ths, the filter follows the fall speed** |

Instruments stay in the target-sound family (clipped-sine lead and stab, octave mids), plus acid_bass and kick_909.

## HUD and text

At most two readouts: `CABLES 4/4` and a `FALL SPEED` meter with a `TOO FAST` line. Title `WHAT STOPS IT?` →
`IT HELD!`. In the slow-mo only: a `SLOW-MO` tag and one numbered step tag at a time, pinned to the part that moves,
with an arrow. The rewind shows `◀◀`.

## As built (changes from the sketch)

- The car path is built from rope-stripe crossings: the car moves one stripe (1.2 units) per lead note, so the car, the rope, the governor wheel and the hook move together. It starts on the top floor (y 30), snaps at 19.2, and is held at 18 in the drop. The rope's travel closes over the loop (-6 stripes, the wheel has 2-fold symmetry).
- In the build, the car rides back up to the top floor in bars 9-10. It waits there in bars 11-12 while strands ping off the cables. The pings carry the lead (quarters, then 8ths, then 16ths) with the snare roll.
- Turn: the drop rewinds up on quarters (bars 17-19), the car settles on the top floor, and the cables rejoin one a beat in bar 20, into frame 0.
- The 909 body glides about a half step down over its first 200 ms. It is tuned +5.4 semitones so it centres on D2. Untuned, it sat near A1 and put 12-30 % of the energy under 60 Hz.
- The acid bass sits in D2/Bb1/G2 (not D1): the E1 floor.
