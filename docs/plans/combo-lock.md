# Plan: Crack the Code (a 4-dial combination padlock)

Slug `combo-lock`, composition `ComboLock` (cover `ComboLockCover`), series **How Things Work** (Locks #2, the follow-up
to `key-lock`). Status: **built, awaiting owner review** (2026-12-04). The owner approved the sketch; the full build is in
`prod-ready/combo-lock/` (post.md has the gates). The look-test stills were replaced by the composition.

**Changed in the sketch:** the lead is the wheel being turned (outlined), not always wheel 1, so the hook never stops
in the build. Digit d plays chord tone d % 6 (root, 3rd, 5th, root+8va, 3rd+8va, 5th+8va). The build keeps a kick on
every beat (the hand pulsing tension on the shackle). In the drop each wheel rolls into its digit during its own beat
(16th, 16th, STOP held on the off-beat 8th), rolling up in odd bars (call) and down in even bars (answer); the open
lock knocks against the chest on each beat (kick). Opening: as on a real padlock the body drops off the shackle
(4.6 units) and swings out round the long leg; the camera pulls back and up so the chest's gold glow fills the top of
the frame. A front plate with a one-digit window shows the code before the cutaway; in the cutaway each wheel's digit
is a crisp label beside it, and a notch that lines up shows as a black slot over a green lug.

## Why this topic

Key Lock is the channel's best video by far (Buffer, 2026-12-04): Facebook 7,233 impressions (next best eight-bits
1,203), TikTok 2,727 views (next best 550), Instagram 1,874 (eight-bits 1,979). The two best on Facebook are both
"how an everyday thing works inside". The weakest are abstract waves (mach-one, glass, speaker).
What carried Key Lock: an object everyone touches daily, a cutaway that shows the hidden mechanism, small countable
parts (5 pins, each a note) and visible fail/success stakes (red pin + CLUNK vs. all green + the turn).

YouTube Shorts research (2026-12-04): the top "how a combination lock works / how to crack one" Shorts have 10.7 M
and 5.1 M views, "how a safe lock works" 2.9 M. The demand is there; our twist is that the mechanism plays the track.

A 4-dial padlock (luggage / bike / locker lock) rather than a safe: everyone has held one, and its four wheels sit
side by side in full view, where a safe's wheel pack is stacked and hidden.

**Which rules apply.** Built as an entertainment episode (audience contract, quality gates, no code card, no lesson
recap), with the mechanism shown as it really is: a key-lock-style cutaway. The cracking is staged (each dial sets
on its beat); the post says so.

## The mechanism (as drawn; check against a source before anything goes into a caption)

- The shackle's long leg runs down through the 4 number wheels. It carries 4 small **lugs** (teeth), one per wheel.
- Each number wheel sits on a **sleeve** with one **notch** (gate) cut in it. The sleeve turns with the wheel.
- The shackle can only lift out when every notch faces its lug. One notch turned away and that lug catches on the
  sleeve: the shackle jerks and stops.
- Cracking by feel (real technique, simplified): pull up on the shackle so the lugs press on the sleeves; turn one
  wheel until its notch slips under the lug, and the shackle rises a hair. That wheel is set; go to the next.
- Each wheel has 10 digits, 36° a step, with a detent click per digit.

## The idea in one line

A padlock on a treasure chest. Wrong codes jerk the shackle against the wheels and CLUNK; a cutaway shows the four
notches and the lugs; the wheels are cracked one by one; on the drop the shackle springs open and the chest lid
blows open with gold light. **The code is the melody:** the digits rolling past on wheel 1 play the hook.

**Hook (first 2 s):** title `CRACK THE CODE` over a big brass padlock filling the frame, its 4 wheels already rolling
on frame 0 (each click a note), then the first tug on beat 1 of bar 2: CLUNK, `DIALS SET 1/4` flashes red.

## Clock

**163.64 BPM at 30 fps: 11 frames a beat.** 24 bars = 96 beats = 1056 frames = **35.2 s**.
A 16th is 2.75 frames, so 16ths do not sit on whole frames: audio stays on the exact beat grid (beat is the time
authority, as in the even-16th-grid fix), the picture shows each click on the nearest frame (max 0.5 frame off,
inside the ±1 frame budget). Detent clicks are drawn as snaps, so a frame-rounded snap reads as on time.

## Entities, actions, sounds

| Entity | Visible action | Sound (bus) | Rhythm |
|---|---|---|---|
| Shackle tug (a gloved hand pulls the shackle up) | shackle jerks up and the lugs hit the sleeves; the lock body jolts | **Kick**: short punchy kick (`kick_909`, short decay) + a **separate sub** on the chord root | every beat in tries and drop; set pattern in the build |
| Wheel 1 (outlined, the hook wheel) | each digit clicking past the window | **Lead**: clipped sine (target sound); the digit picks a chord tone (0 = root, 1 = third, 2 = fifth, 3 = root up...) | 16ths while rolling; the digit it stops on is a held note |
| Wheels 2-4 | each digit clicking past | **Hats** `metal_hat`, one per click, accent when a wheel stops | 16ths |
| Wheel sleeve under the turning wheel (cutaway) | the notch steps around | **Bass**: chord root per 8th; octave up while its notch is near the lug; 16th chromatic pickup into each stop | 8ths |
| A notch lining up with its lug | the notch flashes green, then glows | **Stab** note, that wheel's chord tone, one bus per wheel | on the stop |
| Notch line (glowing line through the notches) | brighter with each wheel set | Held **mid saws** dyad, louder per set wheel; cut when the line goes dark | held |
| Blocked tug | a red lug catches, shackle jerks ~2 px and drops back | **CLUNK**: root + octave stab, choked after one 16th, with a kick accent | on the try beat |
| Shackle springs open | shackle shoots up and swings 90° out | full **chord stab** (one bus per voice) + **clap** | drop downbeats |
| Chest lid | lid bursts open, gold light floods the frame | **Clap** + chord stab (with the shackle) | bar 13 b1, each drop bar |
| Last wheel in the build | spins fast through its digits | **Snare roll** `electronic_snare` on the chord | bar 12 b3-4 |

Every pitched note is a tone of the current chord. Nothing sounds without a visible cause.

## Section plan

Key **B Phrygian dominant** (B C D# E F# G A): the raised third gives a heist / treasure colour; the C -> B
half-step (Phrygian cadence) lands every drop.

| Bars | Section | Action | Chords (1 bar each) | Hook | Big visible event |
|---|---|---|---|---|---|
| 1-4 | Wrong codes | Code 1 2 3 4 rolled in, tug: CLUNK; code 9 0 0 9, tug: CLUNK | B B C B | A (wheel 1 rolls 0 -> 1), A' (-> 9) | two blocked tugs, red lugs |
| 5-8 | Inside | The front half of the body cuts away: shaft, 4 lugs, 4 notches; try 3 gets 3 of 4, one red lug blocks; camera pushes in on it | Em Em Am Am | B (call), B' (answer) | 3/4 green, one red |
| 9-12 | Crack it | Hand holds tension; one wheel per bar rolls until its notch slips under the lug (green, shackle rises a hair): bars 9, 10, 11, 12 b1; bar 12 b3-4 snare roll | Am C Em C | A'' rising: each set wheel adds a held stab, a chord growing 1 -> 4 | 4/4 on the last beat of bar 12 |
| 13-16 | Drop | Shackle springs open on bar 13 b1, chest lid bursts open, gold light. Then each bar: wheels scramble and roll back to the code on 16ths, the shackle snaps shut and springs open again | B C Am C | C: the code at 16ths (the drop hook) | lid open, coins spill |
| 17-20 | Drop 2 | Camera swings to the other side (±20° limit), the chest light goes green; new chords map the same code to new notes | Em Am C C | C' (same digits, new chord tones) | every notch green every bar |
| 21-24 | Lock up | Lid closes, shackle pushed back in, wheels rolled back to 1 2 3 4 (the first frame's code) | B C B C | A answer (wheels rolling back), ends on the intro texture | back to the first frame |

The code is **3 7 0 5** (chosen for the hook: wheel 1 = 3 lands on the root an octave up; to be confirmed by ear in
the sketch). The video reveals it; the caption asks for a guess.

Checks against the rules:
- **Hook varies every 4 bars at most:** A A' | B B' | A'' | C | C' | A-answer. Different codes in bars 1-8 give
  different phrases.
- **Something new every 8 bars at most:** bar 5 (cutaway), 9 (cracking), 13 (drop, lid), 17 (camera, chords),
  21 (lock up).
- **Three parts from bar 1:** kick + sub, lead (wheel 1), hats (wheels 2-4), bass from bar 1 under the rolling wheel.
- **Cadences:** bar 12 C -> bar 13 B into the drop; bar 24 C -> bar 1 B closes the loop.

## Sound vs the last three videos

| Video | BPM | Key | Kick | Lead | Groove / bass |
|---|---|---|---|---|---|
| 1000 Bricks | 150 | C Aeolian | rumble kick (tuned 909 + rumble tail) | clipped sine, one note per brick | industrial rumble, debris hats |
| Beat Race | 128.57 | A Phrygian | hard kick_909, tuned D2 | clipped sine call / answer | galloping clipped-sine bass |
| The Beat Factory | 150 | F Aeolian | swoop | clipped sine on two arms | driving, acid bass 16ths |
| **Crack the Code** | **163.64** | **B Phrygian dominant** | **short punchy kick + separate sub** | **clipped sine arpeggio from the rolling digits, held note on each stop** | **straight driving 16ths: detent-click hats on every 16th, 8th bass with pickups** |

Differs from every one of the three on tempo, key and kick (and from Beat Race on groove too). The lead stays in the
clipped-sine family (owner: Beat Race v1's sync_lead/trance_pluck "feels bad"). Key Lock itself was 150 / E Phrygian
/ swoop, so it also differs from its predecessor on all three.

Mix: kick the loudest stem (~4 dB over the lead), kick and bass +3 dB over the band fit, bass floor E1 or above.

## Scene and look

- A brass 4-dial padlock, big: body about 240 px wide at the 360 x 640 base, centred around y = 250, hanging from the
  hasp of a dark wooden treasure chest, a warm lamp above. Camera sways ±20°, tilted 15-20° down, never behind the
  lock.
- Digits on the wheels are drawn in the crisp UI layer (Press Start 2P), so they stay legible after dithering.
- Cutaway (bars 5-24): the front half of the body goes, showing the steel shaft (light steel), its 4 lugs (gold),
  the sleeves (dark steel) and their notches. Green = notch on its lug, red = a lug catching.
- Wheel 1 has a thin bright outline, so the viewer links the melody to it (as pin 1 in Key Lock).
- Drop: the chest lid bursts open with gold light and pixel coins (the world changes; coins are incidental motion).

**Storyboard first:** six stills from the real scene code (wrong code blocked, the cutaway with one red lug, the
build at 3/4, the drop with the lid open, drop 2, locked again), checked at phone size before any music.

## On-screen text

Top panel: `CRACK THE CODE`. Two readouts: `DIALS SET n/4` and `CODE ? ? ? ?` (digits fill in as wheels set).
Short captions only where needed to follow it (less-text rule): bars 5-6 `EACH DIAL HAS A NOTCH`, bars 7-8
`ONE NOTCH OFF / IT STAYS LOCKED`, bar 13 `CRACKED!`. Watermark `@squarewavelab`.

## Loop

Bars 21-24: the lid closes, the shackle goes back in, the wheels roll back to 1 2 3 4, so the last frame is the
first frame's lock and camera. Music: C (bar 24) -> B (bar 1), tail folded with `finish_loop`; `check_loop.py`
must PASS.

## Visible events, 16 bars (bars 1-16, 16th grid)

- **Bars 1-2:** wheels roll on every 16th (wheel 1 = lead, 2-4 = hats); the code window reads 1 2 3 4 by bar 2
  beat 1. Tug on beats 1-4 of bar 1 (kick), bar 2 beat 1 the try: CLUNK, lug 1 red.
- **Bars 3-4:** same with 9 0 0 9; CLUNK on bar 4 beat 1; beats 2-4 the hand lets go (kicks continue as tugs).
- **Bars 5-6:** cutaway opens on bar 5 beat 1 (stab); tugs on every beat show the lugs hitting the sleeves; each
  wheel stop flashes its notch (green/red).
- **Bars 7-8:** try 3 (3 7 0 4): three notches green (stab each), lug 4 red, CLUNK on bar 8 beat 1; camera pushes in.
- **Bar 9:** tension held (no tugs; the kick is the hand's re-grip on beats 1 and 3); wheel 1 rolls on 16ths, its
  notch slips under the lug on beat 4: green, stab, `CODE 3 ? ? ?`.
- **Bars 10-11:** wheel 2, then wheel 3, same pattern; the held stab chord grows; the notch line brightens.
- **Bar 12:** wheel 4 sets on beat 1 (4/4), beats 3-4 snare roll as the shackle strains.
- **Bar 13:** beat 1 shackle springs open + lid bursts open (chord stab, clap, kick); beats 2-4 tugs continue as
  the shackle bounces on its hinge; wheels scramble on 16ths.
- **Bars 14-16:** each bar the wheels roll back to 3 7 0 5 on 16ths (drop hook), shackle snaps shut on beat 1 and
  springs open on beat 3 (kick each; chord stab on open).
- **Between sections:** chords (every bar), the cutaway, the number of set wheels, the chest state, the camera side.

## Built (differs from the plan above)

- Codes: tries 1 2 3 4 and 9 0 0 9 (bars 1-4); inside 3 1 0 5 (wheel 2 red) and 3 7 0 3 (wheel 4 red), then a 16th
  scramble to 6 0 3 6 (bars 5-8); lock up 6 4 8 2 and 7 0 1 2 (bars 21-24), the dials ending on frame 0's 9 0 1 2.
- A try = one bar rolling the code in (one wheel a beat: pass on the beat, stop on the off-beat 8th) + one bar of
  CLUNK and an 8th run of one wheel (the answer). Kick on every beat except under the snare roll.
- Drop 2 rolls the wheels in reverse order (4 3 2 1). No hand: the wheels turn by themselves.
- Outside the cutaway the mid dyad is the code window's glow (brighter per dial on its digit); it flashes red on a CLUNK.
- Bass on off-beat clicks only, except in the crack (every step), to keep 60-150 Hz down.

## v2 after owner review (2026-12-04)

The owner found the 8-bar drop (dials rolling away and back into the code while the lock hung open) pointless, and
said a padlock opens upward, not by swinging forward. Now: the body hangs still and the shackle springs up one wheel
pitch (lugs up through the notches, short leg out of the body). Bars 13-16 are a speed-crack: open on beat 1 (chord,
clap, coins), slam shut on beat 2 (kick + clunk) spinning every dial away, roll back into 3 7 0 5 on 16ths (beats 3-4).
Bars 17-18 double time: open, slam on the &, dials snap onto the code on 16ths, open again. HUD shows `OPENED xN` in
the drop. Lock up moved to bars 19-22; 22 bars, 32.3 s.

## Next steps

1. Owner approves this plan (topic, key/tempo, the chest payoff, captions).
2. **Sketch first** (dominoes lesson): an 8-bar music sketch (bars 9-16: crack + drop) and a still/look test of the
   lock and cutaway, for the owner's ear and eye before the full build.
3. Then `sims/combo-lock.ts` -> `music/combo-lock/compose.py` -> `src/videos/combo-lock/`, full QA per
   `docs/quality-gates.md`.
