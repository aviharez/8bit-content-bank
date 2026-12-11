# Color Maze Race (sequel series, episode 1): plan

Status: v2 rendered for the owner's review (2026-12-11). Not committed or posted.

## Series rules (owner, 2026-12-11)

- **A pure race.** The physics is exact and nothing is snapped to the beat.
- **Free music.** The audio does not have to match the bounces. It only needs to be good techno with a solid bass.
- **Never-simple mazes.** Branches, islands, pillars and shortcuts are what keep viewers following.
- **Bricks that matter.** Brick walls must be legible (cracks and a hits-left countdown) and should matter in the race.
- **Gimmicks for later episodes:**
  - colour-locked blocks that only one colour can break;
  - boost pickups that speed up the ball that takes them.

## Brief

Four techno balls (red, blue, yellow, green) race through a branching 3D maze on a table in a dark neon arcade. Each
ball keeps one constant speed and bounces in straight lines. A purple flood fills the maze from the start room. Four
green brick walls each break after 4 hits and open a shortcut; a number on each wall counts the hits left. The first
ball across the checkered finish wins, and the place lamps light in finishing order. The viewer picks a colour in the
first bar ("PICK A COLOR!"), and live standings chips show who leads.

Story of seed 250 (chosen from 1,200 races for a shortcut that decides the win):

| Tick | Event |
|---|---|
| 0 | The gate drops |
| 65 | Yellow breaks the first wall (row 3) |
| 106 | Green breaks the middle wall (row 7) alone, with all 4 hits |
| 195-304 | Green hammers the bottom wall (row 17); it breaks at 304, and green takes the shortcut and gains 3 places |
| 358.5 | Green wins, 2.1 ticks (0.19 s) ahead of red |
| after the win | Yellow 377, blue 414.5 |

Ending (no loop in this series, owner 2026-12-11):
- When green crosses, a banner reads "GREEN WINS! BY 0.19 SEC".
- Each finisher parks on the checkered pad in place order, the winner bigger and glowing.
- After the last ball is home, the camera comes down onto the pad and a results card lists the places, with the
  winner's time and the gaps.

## Mechanics note

The physics is exact 2D billiards, simulated event by event in continuous time (sims/color-maze.ts):
- constant speed;
- angle in = angle out on walls, and the corner normal on convex corners;
- equal-mass elastic ball-ball collisions, renormalised to race speed.

The race is seeded. The post says it is a simulation.

## Sound (music/color-maze/compose.py)

The track is 163.64 BPM, A Phrygian, with a hard kick_909 tuned to A1, a rolling 16th bass on A2 with Phrygian
half-step pickups, and a clipped-sine hook. It is not synced to the contacts. Only two moments are lined up:
- the build starts as green hammers the last wall (bar 21);
- the intro is 25.5 sixteenths long, so green crosses on the downbeat of bar 25 and the drop lands there.

Sections:
- 1-4 start;
- 5-12 race (hook A', then B);
- 13-20 race (new chords, hook B, then A'; clap, saw stabs);
- 21-24 build (snare roll, rising hook, two beats of air);
- 25-28 drop (hook up high with a harmony, the win stab);
- 29-31 results;
- 32 end (one last kick and a held chord).

Against the last three videos:

| Video | Tempo | Key | Kick | Groove |
|---|---|---|---|---|
| Top Battle | 128.57 | C Aeolian | hard 909 | bouncy off-beat |
| Claw Duel | 150 | F# minor | 909 | chaser 8ths |
| Sewing | 150 | D Aeolian | swoop | rolling 16th acid |
| **Color Maze** | **163.64** | **A Phrygian** | **909** | **fast rolling 16th bass** |
