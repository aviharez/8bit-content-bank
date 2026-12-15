# Will It Fall? (E14: a tower's sensors, as sound)

Second scenario video after the 2026-12-15 pivot (docs/reference-the-lab.md). The owner picked "Gedung vs gempa" from
four scenario ideas on 2026-12-15. History, so the next build can skip the dead ends:
- **Sketch v1** ("suaranya agak aneh"): continuous cosine glides through tones outside the scale.
- **Sketch v2** ("terlalu happy"): Phrygian dominant with major-third endings.
- **Sketch v3**: C Phrygian minor tones, but still had a break bar. The owner asked "do The Lab's videos always have a
  break?" Only 2 of their 7 do, so the break was dropped.
- **Sketch v4**: no break bar. Approved.
- **Look**: a console in the style of The Lab's reels (riveted metal, hazard stripes, a window, a gauge, a desk with a
  mug), but our own layout.
- **Ending**: the owner asked for a zoom into the building at the climax instead of watching it on a screen, and chose
  "Roboh beneran" (it really falls).
- **Recorder**: the owner asked for the recorder to work like a monitor, with the paper still and the pens moving.

Approved 2026-12-16 ("Ok approved").

## Brief
A seismic console in a control room looks out through a window at a night city. Its tallest tower has a gold damper
ball hanging in its glass crown. A paper recorder plays the tower and the ball as sound: the graph's height is the
pitch you hear (red pen = tower, blue pen = ball).
1. The ground hums.
2. The tower sways, wider every bar.
3. The ball swings against the sway, and the sway shrinks.
4. Aftershocks: the gap between jolts halves every bar.
5. THE BIG ONE: the camera dives through the window to the tower. It swings full, and the ball fights it.
6. The ball's cables snap.
7. The top half breaks off and falls into the city, and the floors below pancake one by one.
8. In the dust, the ground still hums. A white flash leads back into the first frame.

- **Hook (0-2 s):** "WILL IT FALL?", the tower in the window, the needle tremor drawn and heard on 16ths, and `M 3.1`.
- **Stakes:** the magnitude readout (LIGHT, STRONG, MAJOR) and the question in the title.
- **Payoff:** bar 17, the zoom on a pitch dive. In bars 20-21 the cables snap and the tower falls on the fall formula.
- **Staged:** the functions are chosen for sound and drama, not an engineering model. A real tuned mass damper does
  not snap like this; the post says "Staged and animated to the music."

## Clock
138.46 BPM (13 frames a beat), 24 bars = 96 beats = 1248 frames = 41.6 s. Root C4 (261.63 Hz), C Phrygian.
- Pedal: kick_909 on C2 on every beat, plus a C1 sub rumble on the off-beats.
- The pedal stops while the tower comes down (beats 82-92) and comes back for bar 24 to lead into bar 1.

## Event sheet (bars, 1-based)
| bars | chapter | what you see | what you hear |
|---|---|---|---|
| 1-4 | 1 TREMOR | the red pen twitches on 16ths; the mug hops; the tower trembles | tremor voice C/Db/G, kick (view thump), rumble (desk) |
| 5-8 | 2 SWAY | the tower swings, wider each bar; the warning lamp blinks; windows rattle | sway voice (C, Eb, G, Ab), hats (lamp), rattle blips |
| 9-12 | 3 THE DAMPER | the ball swings against the tower; the sway shrinks; blue pen joins | damper voice (a consonance under the tower) |
| 13-16 | 4 AFTERSHOCKS | spikes on the paper, gaps halving 1/2, 1/4, 1/8, 1/16 beat; magnitude climbs | 120 jolt blips |
| 17-19 | 5 THE BIG ONE | white flash, zoom through the window; full swing, the ball fighting | dive, full-swing voice, kick pickups |
| 20 | 6 SNAP | the 4 cables vanish, the ball flies out and drops | high C snap, ball-drop voice |
| 21-23 | 7 COLLAPSE | top half tips over (h = h0 - g t^2/2) and lands (flash, dust); 28 floors drop one by one in 8ths, 16ths, 32nds | fall glide C5 to C2, crash, a blip per floor down the scale; no pedal; then about 0.6 s of silence |
| 24 | 8 DUST | dust, the city flickers on the tremor; white flash into bar 1 | tremor + kick + rumble return |

The recorder (bars 1-16): the paper stays still and the pen carriage sweeps left to right, one sweep per chapter,
writing over the last chapter with a blank gap just ahead of the pens.

## Last 3 videos' sound vs this
| Video | Tempo | Key | Kick | Bass |
|---|---|---|---|---|
| Dam Break | 150 BPM | F Phrygian | swoop onto F2 | held F1 sub pedal; numpy function lead |
| Elevator | 128.57 BPM | D Aeolian | kick_909 | acid 16ths; clipped-sine lead |
| Vending machine | 150 BPM | G Aeolian | swoop onto G2 | rolling; clipped-sine lead |
| **Here** | **138.46 BPM** | **C Phrygian** | **kick_909 on C2 (drive 10)** | **C1 sub rumble on the off-beats**; numpy function voices for tower and ball |

## Loop
The last half beat fades to white, and the first 5 frames fade in from white, from the console with the tower intact.
The music ends on the bar-1 texture (tremor + kick + rumble) and the tail folds onto the start (`finish_loop`).
