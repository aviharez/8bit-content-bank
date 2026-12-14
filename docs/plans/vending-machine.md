# Plan: It's Stuck! (how a vending machine checks your coin)

Slug `vending-machine`, composition `VendingMachine` (cover `VendingMachineCover`), series **How Things Work**.
Status: **approved** (2026-12-14, "Oke approve"). The owner picked this idea from five ("Oke coba nomor 1"), saw the
sketch (three stills + 12-bar music) and gave the build go-ahead ("Oke lanjut").

## The idea in one line

A bag of chips hangs stuck on the front of its spiral in a vending machine on a night-time subway platform. One more
turn of the spiral will drop it, so you need the machine to take your coin. Washers, a small foreign coin and a light
token go in and get spat out with a CLUNK. The coin checker comes apart in a cutaway: three tests in a row (SIZE,
MAGNET, WEIGHT) and a gate that sends each coin to the cash box or back out. Real coins pass all three, the credit
fills, B3 is pressed, the spiral turns, and on the drop the stuck bag falls **and** yours falls behind it: two for one.

**What the viewer takes away:** "a coin has to pass three tests in a row (size, magnet, weight), or the gate throws it
back." Shown on one coin slowly before the fast tries.

**Hook (first 2 s):** wide shot of the glowing machine on the platform; the stuck bag hangs tilted on B3, title
`IT'S STUCK!`. On beat 1 a coin drops into the slot, rattles down on 8ths and on beat 4 CLUNKs into the return cup;
HUD `CREDIT 0/2` and `LAST COIN ✗` in red. Stakes: a stuck snack and a machine that refuses your money.

**Loop joke:** in the last bars the next bag in the row shuffles forward and hangs on the edge again: stuck, back to
frame 0.

## The mechanism (as drawn; staged, simplified)

Classic mechanical coin checkers (pre-electronic, still in older machines) test a coin as it rolls down a track:
- **Size:** the coin rolls on a rail with a gap; a coin that is too small drops through the gap (reject). A coin that
  is too big does not fit the entry.
- **Magnet:** a strong magnet beside the track. Steel washers and slugs stick to it (reject; the return lever wipes
  them off). Real coins are non-magnetic: the magnet only brakes them a little (eddy currents) and they roll on.
- **Weight:** a small cradle (a balance) at the end of the track: a real coin is heavy enough to tip it; a light token
  is not, and slides off the wrong side (reject).
- **Gate:** passed coins fall into the ACCEPT chute (cash box, credit +1); rejects fall into the RETURN chute to the
  cup at the bottom.

Real modern machines mostly check coins electronically (coils measuring the metal); the three-test track is the
classic mechanical version, staged so each test lands on a beat. The post says the mechanics are simplified. Check
against a source before anything goes into a caption.

Build changes from the sketch: the stuck slot is **B3** (column 4 hid behind the window frame from the 3/4 camera);
the checker sits behind a **see-through window** in the control panel instead of a cutaway, so it is visible in the wide
shots too; the turn has no end caption (the question goes in the post caption, and the loop's last frame matches the
first).

## Story by section (20 bars; superseded in detail by the event sheet below)

| Bars | Section | What happens | Music |
|---|---|---|---|
| 1-2 | Hook | wide: the machine, the stuck bag on B3. Bar 1 a washer goes in, rattles down, CLUNK in the return cup; bar 2 a small coin, CLUNK. Camera pushes to the coin slot | swoop kick, off-beat rumble bass, hook: the coin's rattle (call) and the CLUNK (answer) |
| 3-4 | Inside | the camera goes through the slot into the cutaway checker; beat by beat the parts light up: SIZE gap, MAGNET, CRADLE, GATE (a stab each). Bar 4 the washer replays slowly: it sticks to the magnet (CLUNK), the lever wipes it into RETURN | mids enter on the cash box's glow |
| 5-6 | The rule | one real coin rolls through slowly: SIZE ding, MAGNET ding (it slows, does not stick), WEIGHT ding (the cradle tips), the gate sends it to ACCEPT. CREDIT 1/2. Caption `SIZE, MAGNET, WEIGHT` / `PASS ALL 3 OR IT'S OUT` | half-time feel, the lead on that one coin |
| 7-10 | Wrong coins | one try a bar, each failing a different test: a small coin falls through the gap, a washer sticks, a token is too light, a second washer. The hook goes as far up as the coin got before failing, then the CLUNK | hook A A' B A'', CLUNK each bar |
| 11-12 | Last coin | a real coin: three dings, slower and slower (snare roll); the gate opens on bar 12 beat 4. CREDIT 2/2 | build: snare roll, lead rising |
| 13-14 | B4 | out to the front; B, 4 pressed (two beeps); the spiral turns one click a beat, both bags inch forward, the stuck one tips further... kick out in bar 14 beats 3-4 | build peak |
| 15-18 | Drop | 15: the last click, the stuck bag falls, ours falls behind it (two chord stabs); 16: they land in the bin, the flap swings; 17-18: the bags slide out onto the platform, the display flashes `2 FOR 1` | chord stabs, rolling bass, full hook |
| 19-20 | Turn | camera back to wide; the next bag in the row shuffles forward and hangs on the edge: stuck again. Caption `WHAT DID IT EAT FROM YOU?` | thins to the intro texture |

Every drop bar changes the world (bags fall, land, slide out, the next bag moves up).

## Sound

**150 BPM at 30 fps: 12 frames a beat** (a 16th = exactly 3 frames). **G Aeolian** (G A Bb C D Eb F).
Chords keep G in every one so the held swoop kick (pitched G2) is always a chord tone: Gm (G Bb D), Eb (Eb G Bb),
Cm (C Eb G), Gm.

Last three videos and this one (it differs from each on at least three):

| Video | Tempo | Key | Kick | Groove / bass |
|---|---|---|---|---|
| Top Battle | 128.57 | C Aeolian | hard 909 on C | bouncy off-beat |
| Color Maze | 163.64 | A Phrygian | 909 | fast rolling 16th bass |
| Luggage lock | 138.46 | F Phrygian | short punchy 909 + separate sub | driving straight 16ths |
| **Vending machine** | **150** | **G Aeolian** | **swoop (held, onto G2)** | **industrial: off-beat rumble bass, metal clinks on 16ths** |

Instruments stay in the approved target-sound family (clipped-sine lead and stab, target bass, octave saw mids).

| Visible cause | Sound |
|---|---|
| the machine's front light pulsing, every beat | kick: swoop on G2, held to the next hit |
| the cash-box/coin LEDs blinking on the off-beats | bass: off-beat rumble (target bass) |
| the coin rolling and bouncing down the track | lead: clipped sine, one note per bounce |
| a coin rejected into the return cup | CLUNK: root + octave stab choked after a 16th, with a clap |
| the coin hitting metal parts / the rail's rivets | metal_hat on the 16ths (industrial texture) |
| a test passed (part lights green) | ding: high stab on the chord's 5th |
| the cash box glowing as credit grows | mids: octave saws held per chord |
| the spiral's clicks | lead 8ths in the B4 section |
| the bags falling and landing | chord stabs (three voices, own buses) |

## Event sheet (as built; the sim `sims/vending-machine.ts` is the source)

Beats count from 0; bar n starts at beat 4(n-1). Every pitched note is a tone of its bar's chord.

| Bars | Chords | Events (beat: what you see -> what you hear) |
|---|---|---|
| 1 | Gm | 0 washer into the slot (lead), .25 entry, .5 rail 1, 1 over the SIZE gap: lamp green (ding), 1.25-1.5 drops to rail 2, 2 jumps up onto the MAGNET: lamp red, tips glow (pop), 2.5 wiped off onto the red slide (lead), 3 lands in the return cup (CLUNK + clap); `LAST COIN MAGNET X` |
| 2 | Eb | 4 small coin in, 4.25-4.75 rail 1, 5 falls through the SIZE gap: lamp red (lead), 5.5-6.5 the red slide, 7 CLUNK in the cup; `SIZE X` |
| 3 | Gm | camera into the checker. 8 / 9 / 10 / 11: SIZE rail, MAGNET, WEIGHT cradle, CASH/RETURN light up (pop) and blink on the 16ths (lead); their labels appear |
| 4 | Cm | the washer again on 8ths: 13 SIZE ding, 14 sticks to the magnet (pop), 14.5 wiped, 15 CLUNK |
| 5-6 | Gm Eb | the rule, one real coin on 8ths: 17.5 SIZE ding, 20 MAGNET ding (no stick), 21.5 onto the cradle, 22 the cradle tips (ding), 23 into CASH (pop): `CREDIT 1/2`; bass in half time; caption `PASS ALL 3 / OR IT COMES BACK` |
| 7 | Gm | small coin: 25 SIZE X, 27 CLUNK |
| 8 | Eb | washer: 29 SIZE ding, 30 MAGNET X (pop), 31 CLUNK |
| 9 | Cm | blue token: 33 SIZE ding, 34 MAGNET ding, 34.5 the cradle does not tip: WEIGHT X, 34.75 slides off, 35 CLUNK |
| 10 | Eb | grey steel slug: 37 SIZE ding, 38 MAGNET X, 39 CLUNK |
| 11-12 | Cm Eb | the last real coin: 41.5 SIZE ding, 43 MAGNET ding, 44 onto the cradle; 44 / 45 / 46 the cradle teeters (lead), 46-48 snare roll, 47 it tips (ding), 48 CASH: `CREDIT 2/2` |
| 13 | Gm | 49 key B (pop), 49.5 key 3 (pop): display `B3`, credit spent; 50 / 51 / 52 the B3 spiral clicks a quarter turn each (lead), the bags inch forward |
| 14 | Cm | 54-55.5 the spiral jitters on 8ths (snare), kick out on beats 3-4 |
| 15 | Gm | 56 the last eighth-turn: the stuck bag falls (chord + clap), 57 hits row C's edge, 58 row D's edge (lead); 58 ours falls (chord), 59 / 59.5 edges |
| 16 | Eb | 60 both land in the bin (chord + clap), hops 60.25-61.5 (lead), 62 the flap swings open (pop) |
| 17 | Cm | camera down to the floor in front of the machine. 64 both shoot out through the flap (chord + clap), tumble on the 16ths (lead), 66 / 66.5 land on the tiles; display `2FOR1` |
| 18 | Gm | 67-68.5 hops (lead), 68-71 the `2 FOR 1!` title flashes on the beats with the display (pop; the display is out of the floor shot), 68 settle (chord) |
| 19 | Eb | 72-74.5 the bags skid apart across the tiles (lead 16ths), 75 / 75.5 each slides out of the shot (left, right); camera back to wide from 74 |
| 20 | Cm | 76 / 77 / 78 / 79 the spiral turns once more (lead): the next bag hangs over the edge, stuck again = frame 0 |

Grid parts all through: kick = the SNACKS header and front light pulsing on every beat (swoop on G2; an extra hit on
the "and" of 4 in the drop); bass = the cyan LED strip on the machine's right edge, blinking on the "and" and "a" of
each beat (only the "and" in the half-time rule); hats = the yellow arrows under the coin slot, on the 16ths; mids =
the cash box glowing per bar from bar 3, flashing on the off-beats in the drop.

## Sketch (kept for reference)

- **Look:** the `VendingMachineLook` still (deleted after the build) rendered three key poses: the wide
  opening (machine on the platform, the stuck bag), the cutaway coin checker with a washer on the magnet, and the drop
  (both bags falling). Stills in `out/vending-machine-look-*.png`.
- **Music:** `music/vending-machine/sketch.py` -> `music/vending-machine/output/sketch.wav`, 12 bars of scripted
  notes, no sim: video bars 1-4 (hook + inside), 7-10 (wrong coins), 15-18 (drop).
