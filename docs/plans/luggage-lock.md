# Plan: What's Inside a Suitcase Lock? (a suitcase's built-in 4-dial lock, taken apart)

Slug `luggage-lock`, composition `LuggageLock` (cover `LuggageLockCover`), series **How Things Work**.
Status: **approved** (2026-12-11). The owner asked for a new take, distinct from E4
Crack the Code, and a sketch first; after the v2 look (lock built into the side panel) they said "4 dial aja, lanjut
bikin video penuhnya": 4 dials, full video. Code **2 4 5 8**. The event sheet below is what `sims/luggage-lock.ts` writes.

## How it differs from E4 Crack the Code

| | E4 Crack the Code | This video |
|---|---|---|
| Object | big brass hanging padlock, dials stacked vertically on the side | the lock built into a modern suitcase's side panel, across the zip seam: 4 thumbwheels in a row, a release button on top, the two zip pulls' tabs plugged into its slots (no shackle) |
| Place | treasure chest, warm wood | airport baggage-claim carousel at night: cool blue/teal, a lit BELT 4 sign, an amber beacon, an LED strip on the belt edge |
| Story | crack the code by feel, one wheel at a time | try the codes everyone uses (CLUNK each), take the lock apart to see why, then the real code |
| Payoff | chest lid opens, coins | the button goes down, both zip pulls spring out of their slots, the zip runs open round the case, the lid bursts open |
| Ask | "can you hear the code?" | "comment your 4-digit code" |

## The idea in one line

A suitcase rides the carousel, its built-in 4-dial lock holding both zip pulls. Everyone's favourite codes (1234, 0000,
1111, 7777) fail: the button is pushed and stops with a CLUNK. The lock comes apart in an exploded view so you see why
(four wheels, each with one notch, and a toothed bar that only drops when every notch faces it); the real code goes in,
the button pushes the bar down, its hooks let go of the pulls, springs throw them out and the suitcase unzips itself
and bursts open on the drop.

**What the viewer takes away:** "each wheel hides one notch; the lock opens only when all four notches line up under
the bar." One sentence, shown on one wheel slowly before it is shown on four fast (feedback: explain the mechanism).

**Hook (first 2 s):** wide shot of the carousel, the suitcase gliding in, its side panel and lock facing the camera; on
frame 0 the wheels are already rolling to 1 2 3 4 (each click a note), beat 4 the button is pushed and CLUNKs, the HUD reads
`TRIED 1234 ✗` in red. Title `WHAT'S INSIDE?`. Stakes: a locked case and a growing list of failed codes.

## The mechanism (as drawn; check against a source before anything goes into a caption)

- A modern hard-shell suitcase has its lock built into the shell, on the side panel across the zip seam (owner,
  2026-12-11: "di koper modern lock angkanya di pinggir"). The two zip pulls meet there; each pull's flat **tab**
  plugs into a **slot** on the module's top edge.
- Four thumbwheels on one horizontal axle. Each wheel turns a **sleeve** with one **notch** (gate) in its rim.
- Over the sleeves lies a **locking bar** with four **teeth**, one per sleeve, and two **hooks** reaching up into the
  slots, through the tabs' holes. A spring holds the bar up; the **release button** on top pushes it down.
- If any notch faces away, its tooth lands on the sleeve's rim: the bar stops, the hooks keep the tabs (CLUNK).
- When all four notches face up, the teeth drop into them, the hooks slide clear, and small **springs** in the
  slots throw both tabs out: the zip is free.
- Real built-in TSA locks usually have **3** dials; the brief asks for 4 (a 4-digit code to comment). Owner to pick.
- Wheels have 10 digits, 36° a step, a detent click per digit.

The mechanics are staged (each try lands on its beat); the post says so.

## Story by section (20 bars, sketch timing; fixed in the event sheet after approval)

| Bars | Section | What happens | Music |
|---|---|---|---|
| 1-2 | Hook | wide: carousel, suitcase glides in, camera pushes to the lock. Try 1234 (bar 1), then 0000 (bar 2), each CLUNK, red teeth flash | kick + sub, bass, hook (wheel rolls = call, CLUNK = answer), beacon hats |
| 3-6 | Teardown | 4 screws spin out on the beats, the front shell lifts off, the parts float apart in an exploded view: wheels, sleeves, toothed bar, springs, zip pulls | hook moves to the parts popping out; mids enter |
| 7-10 | The rule | the parts click back together as a cutaway; ONE wheel turns slowly, its notch comes round to its tooth: green; caption `ALL 4 NOTCHES MUST LINE UP` | half-time feel, the lead on that one wheel |
| 11-14 | Everyone's codes | 1111, 7777, 1212, 6666 in quick tries, each a CLUNK; the teeth show 1, 2, 3 green... never 4 | hook A A' B A'', CLUNKs louder each try |
| 15-16 | Build | the real code dials in wheel by wheel, each notch green with a ding, snare roll | snare roll, riser in the lead |
| 17-20 | Drop + turn | 17: button down, bar drops, both pulls spring out of the slots; 18: zip runs round the case on 16ths; 19: lid bursts open; 20: lid shuts, zip back, tabs click in, wheels scramble to the first frame. `COMMENT YOUR CODE` | chord stabs, rolling 16th bass, full hook; bar 20 thins to the intro texture |

Every drop bar changes the world (pulls out, zip open, lid open, reset), per the payoff-needs-a-cause rule.

## Sound

**138.46 BPM at 30 fps: 13 frames a beat** (a 16th = 3.25 frames: audio on the exact beat grid, picture snaps to the
nearest frame, as in the even-16th-grid fix). **F Phrygian** (F Gb Ab Bb C Db Eb): the Gb half step over F is the
dark airport-at-night colour, and the Gb -> F fall lands each CLUNK.
Chords: Fm (F Ab C), Gb (Gb Bb Db), Db (Db F Ab), Ebm (Eb Gb Bb).

Last three videos and this one (it differs from each on at least three):

| Video | Tempo | Key | Kick | Groove / bass |
|---|---|---|---|---|
| Claw Duel | 150 | C# Aeolian | swoop | bouncy off-beat, rolling winch 16ths |
| Top Battle | 128.57 | C Aeolian | hard 909 on C | bouncy off-beat |
| Sewing machine | 150 | D Aeolian | swoop | rolling 16th acid |
| **Luggage lock** | **138.46** | **F Phrygian** | **short punchy 909 + separate sub** | **driving straight 16ths: the dial clicks; rolling bass off the kick** |

Instruments stay in the approved target-sound family (clipped-sine lead and stab, target bass, octave saw mids).

| Visible cause | Sound |
|---|---|
| the amber beacon over the belt flashing, every beat | kick: short `kick_909` + separate `sub_bass` on the chord root |
| the LED strip on the belt edge chasing | bass: rolling 16ths between the kicks (target bass) |
| a wheel's digit clicking past | lead: clipped sine, digit -> chord tone |
| the button pushed but blocked, red teeth | CLUNK: root + octave stab, choked after one 16th, with a clap |
| the yellow code marker over the dial window blinking | hats: `metal_hat` on the off-beat 8ths (16ths in the drop) |
| the BELT 4 sign glowing | mids: octave saws held per chord (flashing on the off-beats in the drop) |
| the thumb trembling on the button | snare roll (build) |
| parts floating apart / snapping back, the bar bouncing on its spring, the pulls swinging, clothes flying out and back | lead notes (8ths / 16ths) |
| a screw / part popping out (teardown) | stab notes on the beats |
| a notch lining up, green | ding: high stab on the chord's 5th |
| the pulls springing out, lid bursting | chord stabs (three voices, own buses) |
| the zip running round the case | lead 16ths rising + bass 16ths |

## Sketch (2026-12-11)

- **Look:** `LuggageLockLook` (Remotion still, `src/videos/luggage-lock/`) renders three key poses: the wide opening
  shot on the carousel (lock on the side panel), the exploded teardown (pulls, bar, wheels, face plate stacked
  apart), the cutaway with a failed try. v1 stills used a hanging padlock; the owner pointed out modern suitcases
  have the lock built into the side, so v2 is the built-in module. Stills in `out/luggage-lock-look-*.png`.
- **Music:** `music/luggage-lock/sketch.py` -> `music/luggage-lock/output/sketch.wav`, 12 bars with scripted notes, no
  sim: video bars 1-4 (hook + teardown start), 11-14 (everyone's codes), 17-20 (drop + turn).

## Event sheet (built, 2026-12-11)

20 bars of 4 beats, 13 frames a beat, 1040 frames (34.67 s). Beat = time authority; frame = round(beat x 13).
Code **2 4 5 8**; the first frame shows **8 3 6 7** and the last bar scrolls back to it. Every try: the four wheels
roll in turn on 16ths through beats 1-3 (three clicks each, each a lead note: digit d plays chord tone d % 6), the
button is pushed on beat 4 (CLUNK + clap, the HUD's LAST TRY flashes red). Every beat: the beacon flashes (kick +
sub). Between the beats: the LED strip chases (bass 16ths). Off-beat 8ths: the code marker blinks (hats).

| Bar | Chord | Camera | Events |
|---|---|---|---|
| 1 | Fm | wide on BELT 4, pushing in to the lock | try **1234**, CLUNK (0/4) |
| 2 | Gb | close on the lock | try **4321**, CLUNK (0/4) |
| 3 | Fm | close on the lock | a screw spins out on each beat (pop stab + three lead 16ths each) |
| 4 | Db | to the exploded view | beat 1 the face plate drops away (held stab); 8ths: the parts float apart a step each (lead, climbing) |
| 5 | Fm | exploded | each wheel spins on its own beat (3-4 clicks): the notch on its sleeve goes round. Caption EACH WHEEL HAS ONE NOTCH |
| 6 | Gb | exploded -> cutaway | 8ths: the parts snap back together, the face plate leaves the frame (lead, falling; pop on beat 1) |
| 7 | Db | cutaway (mechanism) | wheel 1 turns one click a beat, 5 -> 4 -> 3 -> **2**: its notch comes up, the tooth turns green (ding). Half-time bass. Caption ALL 4 NOTCHES UP / OR THE BAR CAN'T DROP |
| 8 | Ebm | cutaway | beat 1 the button: one green is not enough, CLUNK; the bar bounces on its spring (lead falling on 8ths) |
| 9 | Fm | cutaway | try **1111**, CLUNK (0/4) |
| 10 | Gb | cutaway | try **2222**, CLUNK (1/4, ding on wheel 1) |
| 11 | Db | cutaway | try **5555**, CLUNK (1/4) |
| 12 | Ebm | cutaway | try **2468**, CLUNK (3/4: dings on wheels 1, 2, 4; wheel 3 red) |
| 13 | Db | cutaway | wheel 3 alone, the wrong way: 6 -> 7 -> 8 -> 9, one click a beat |
| 14 | Ebm | cutaway | wheel 3 back on 8ths 9 -> 8 -> 7 -> 6; beats 3-4 the thumb trembles on the button (snare roll, kick out) |
| 15 | Fm | cutaway -> the case | beat 1 the last click **5**: 4/4 green (ding), the button goes down, the bar drops, both pulls spring out (chord stab + clap); the pulls swing on 8ths. HUD: CODE 2458 OK. Mids flash on the off-beats, hats 16ths |
| 16 | Gb | the case | the zip runs round on 16ths: one pull up and over the top, one down the side (lead up and back); the seam opens in yellow |
| 17 | Db | the case | beat 1 the lid bursts open (chord + clap); 16ths: twelve clothes fly out |
| 18 | Ebm | the case | beat 1 the lid stops (chord); 8ths: the clothes land on the belt and the floor |
| 19 | Fm | the case | 16ths: the clothes fly back in; beat 3 the lid slams (chord + clap), the face plate flies back on; 16ths: the zip runs back (lead falling) |
| 20 | Gb | the case -> wide | beat 3 the tabs click back in (pop); beat 4 a thumb sweeps the wheels back to 8 3 6 7 (lead 16ths); the camera pulls back to frame 0. Caption COMMENT YOUR 4-DIGIT CODE (bars 19-20) |

Sections: hook 1-2, apart 3-6, rule 7-8, codes 9-12, build 13-14, drop 15-18, turn 19-20. The hook changes with every
try (the digits drive it); the bass halves in the rule; the drop adds chords, flashing mids and 16th hats.
