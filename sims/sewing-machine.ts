// How a Sewing Machine Ties a Knot: floating bobbin lockstitch cutaway, 150 -> 1,200 SPM.
// Plan: docs/plans/sewing-machine.md
//
// Clock: 150 BPM at 30 fps = 12 frames per beat, 6 frames per 8th, 3 frames per 16th (exact integers!).
// 20 bars = 80 beats = 960 frames = 32.0 s.
// Beat is the time authority; every 16th lands on an exact integer frame (zero rounding jitter).
//
// Speed climbs by powers of 2 at an honest fixed 4x slow-mo:
//   bars  1-4  (slow):   1 stitch / 4 beats  (37.5 SPM screen ->   150 SPM real)
//   bars  5-8  (double): 1 stitch / 2 beats  (75.0 SPM screen ->   300 SPM real)
//   bars  9-12 (fast):   1 stitch / 1 beat   (150  SPM screen ->   600 SPM real)
//   bars 13-14 (climb):  1 stitch / 8th      (300  SPM screen -> 1,200 SPM real; bar 14 b4 = tension hold)
//   bars 15-18 (drop):   1 stitch / 8th      (300  SPM screen -> 1,200 SPM real, MAX neon embroidery payoff)
//   bars 19-20 (turn):   1 stitch / 4 beats  (37.5 SPM screen ->   150 SPM real, returns seamlessly to frame 0)
// Total stitches per loop = 4 + 8 + 16 + 8 + 6 + 32 + 2 = 76 exact integer stitches.

import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 150;
export const FPB = 12; // exact: 30 * 60 / 150 = 12 frames/beat, 16th = 3 frames
export const BARS = 20;
const BEATS = BARS * 4; // 80
export const TOTAL_FRAMES = BEATS * FPB; // 960
export const SLOWMO = 4;
const SEED = 4207;

const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

// D Aeolian (D=2, E=4, F=5, G=7, A=9, Bb=10, C=0). One chord per bar.
const CHORD_OF_BAR = [
  "Dm", "Dm", "Bb", "C",   // 1-4: slow
  "Dm", "Bb", "F",  "C",   // 5-8: double
  "Gm", "Bb", "Dm", "Am",  // 9-12: fast
  "Bb", "C",               // 13-14: climb
  "Dm", "Bb", "C",  "Am",  // 15-18: drop
  "Bb", "C",               // 19-20: turn
];

const CHORDS: Record<string, { root: number; tones: number[] }> = {
  Dm: { root: 2,  tones: [2, 5, 9] },
  Bb: { root: 10, tones: [10, 2, 5] },
  C:  { root: 0,  tones: [0, 4, 7] },
  F:  { root: 5,  tones: [5, 9, 0] },
  Gm: { root: 7,  tones: [7, 10, 2] },
  Am: { root: 9,  tones: [9, 0, 4] },
};

const sections = [
  { id: "slow",   fromBar: 0,  toBar: 4,  spm: 150,  what: "close-up cutaway, 1 stitch/bar: pierce, catch, 360 wrap around floating bobbin, snap lock; Hook A" },
  { id: "double", fromBar: 4,  toBar: 8,  spm: 300,  what: "300 SPM: 1 stitch/2 beats, seam marches left, stabs & open hats enter; Hook B" },
  { id: "fast",   fromBar: 8,  toBar: 12, spm: 600,  what: "600 SPM: 1 stitch/beat, 3/4 view of streaming stitch chain, 16th metal hats; Hook C" },
  { id: "climb",  fromBar: 12, toBar: 14, spm: 1200, what: "1,200 SPM: 1 stitch/8th, snare roll on tension disc, bar 14 beat 4 pre-drop hold; Hook C-rise" },
  { id: "drop",   fromBar: 14, toBar: 18, spm: 1200, what: "MAX 1,200 SPM: neon zig-zag embroidery ignites across cloth, glowing rotary halo; Hook D" },
  { id: "turn",   fromBar: 18, toBar: 20, spm: 150,  what: "back to 150 SPM: 2 slow stitches cooling neon glow & gliding back to frame 0; Hook A-turn" },
];

const secAt = (b: number) =>
  sections.find((s) => b >= s.fromBar * 4 && b < s.toBar * 4) ?? sections[sections.length - 1];

// Stitch schedule segments: [fromBeat, toBeat, beatsPerStitch] (0 = hold)
const STITCH_SEGS: [number, number, number][] = [
  [0,  16, 4.0], // bars 1-4:  4 stitches
  [16, 32, 2.0], // bars 5-8:  8 stitches
  [32, 48, 1.0], // bars 9-12: 16 stitches
  [48, 55, 0.5], // bar 13 + bar 14 beats 1-3: 14 stitches
  [55, 56, 0.0], // bar 14 beat 4: pre-drop tension hold (needle poised to slam at beat 56!)
  [56, 72, 0.5], // bars 15-18: 32 stitches
  [72, 80, 4.0], // bars 19-20: 2 stitches
];

/** Continuous stitch count at beat b (exact integer at every segment boundary and at b=80 -> 76). */
function stitchesAt(b: number): number {
  let s = 0;
  for (const [b0, b1, len] of STITCH_SEGS) {
    if (b <= b0) break;
    if (len > 0) s += (Math.min(b, b1) - b0) / len;
  }
  return s;
}

// ---------------------------------------------------------------- Events (common schema)
type MusicEvent = {
  id: string;
  beat: number;
  frame: number;
  entityId: string;
  action: string;
  instrument: string;
  velocity: number;
  durationBeats: number;
  section: string;
  tone?: number;
  accent?: boolean;
  tooth?: number;
};

const events: MusicEvent[] = [];
const counters: Record<string, number> = {};

function ev(
  beat: number,
  entityId: string,
  action: string,
  instrument: string,
  durationBeats: number,
  velocity: number,
  extra: Partial<MusicEvent> = {},
) {
  const b = Math.round(beat * 16) / 16;
  const n = (counters[instrument] = (counters[instrument] ?? 0) + 1);
  events.push({
    id: `${instrument}-${n}`,
    beat: b,
    frame: frameOf(b),
    entityId,
    action,
    instrument,
    velocity: r3(velocity),
    durationBeats: r3(durationBeats),
    section: secAt(b).id,
    ...extra,
  });
}

// 1. KICKS: four-on-the-floor mapped to mechanical phase impacts, resting ONLY on bar 14 beat 4 (pre-drop hold)
for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  for (let beatInBar = 0; beatInBar < 4; beatInBar++) {
    const b = bar * 4 + beatInBar;
    if (bar === 13 && beatInBar === 3) continue; // dramatic 1-beat pre-drop hold before DROP!
    let entity = "needle";
    let action = "plunge";
    if (sec === "slow" || sec === "turn") {
      const phases: [string, string][] = [
        ["needle", "plunge"],
        ["hook", "catch"],
        ["bobbin", "cross"],
        ["lever", "lock"],
      ];
      [entity, action] = phases[beatInBar];
    } else if (sec === "double") {
      [entity, action] = beatInBar % 2 === 0 ? ["needle", "plunge"] : ["lever", "lock"];
    }
    const vel = sec === "drop" ? 1.0 : sec === "climb" ? 0.96 : 0.92;
    ev(b, entity, action, "kick", 0.95, vel);
  }
}

// 2. ACID BASS: rolling 16ths on the 8-tooth rotary drive gear (steps 1,2,3 of each beat leave room for swoop kick!)
// tone: 0 = chord root (low), 1 = octave up, 2 = chord 5th (low)
const BASS_TONE_BY_SEC: Record<string, number[]> = {
  slow:   [0, 0, 1,  0, 0, 0,  0, 1, 0,  0, 2, 1],
  double: [0, 1, 0,  0, 2, 1,  0, 1, 0,  2, 0, 1],
  fast:   [0, 1, 0,  1, 0, 2,  0, 1, 1,  0, 2, 1],
  climb:  [0, 1, 1,  0, 1, 2,  1, 1, 2,  1, 2, 1],
  drop:   [0, 1, 0,  2, 1, 0,  0, 1, 2,  1, 0, 1],
  turn:   [0, 0, 1,  0, 0, 2,  0, 1, 0,  0, 2, 0],
};
const BASS_STEPS = [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15];

for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  const pat = BASS_TONE_BY_SEC[sec];
  BASS_STEPS.forEach((step, idx) => {
    if (bar === 13 && step >= 12) return; // pre-drop hold on bar 14 beat 4
    const b = bar * 4 + step / 4;
    const accent = step % 4 === 2 || (sec === "drop" && step % 4 === 3);
    const vel = accent ? 0.95 : 0.72;
    ev(b, "gear", "tooth", "bass", 0.2, vel, { tone: pat[idx], accent, tooth: step % 8 });
  });
}

// 3. LEAD (sync_lead + harmony): Cyan upper thread pulse bead racing around the floating bobbin
// Distinct catchy call-and-answer per bar; zero adjacent identical 4-bar blocks!
const LEAD_BARS: [number[], number[]][] = [
  // Bars 1-4 (slow): Hook A -> A-ans -> A' -> A''
  [[0, 3, 6, 8, 10, 12, 14],     [3, 4, 5, 6, 5, 4, 3]],
  [[0, 3, 6, 8, 11, 14],         [3, 5, 6, 7, 6, 4]],
  [[0, 2, 4, 7, 10, 12, 14],     [4, 5, 6, 5, 6, 7, 6]],
  [[0, 3, 6, 8, 10, 12, 14, 15], [4, 5, 6, 7, 6, 7, 8, 7]],
  // Bars 5-8 (double): Hook B bouncy syncopated call-and-answer
  [[0, 2, 4, 6, 8, 10, 12, 14],  [6, 4, 5, 3, 6, 4, 7, 5]],
  [[0, 3, 6, 8, 10, 12, 14],     [5, 6, 4, 7, 6, 5, 4]],
  [[0, 2, 4, 7, 8, 10, 12, 14],  [6, 7, 5, 6, 8, 7, 6, 5]],
  [[0, 3, 6, 8, 11, 13, 14, 15], [5, 6, 7, 6, 7, 8, 7, 6]],
  // Bars 9-12 (fast): Hook C driving rotary 16th arp
  [[0, 2, 3, 6, 8, 10, 11, 14],  [4, 6, 5, 7, 4, 6, 7, 5]],
  [[0, 2, 3, 6, 8, 10, 12, 14],  [5, 7, 6, 8, 5, 7, 8, 6]],
  [[0, 1, 3, 6, 8, 9, 11, 14],   [6, 7, 5, 8, 6, 8, 7, 9]],
  [[0, 2, 4, 6, 8, 10, 12, 14],  [7, 6, 8, 7, 9, 8, 7, 6]],
  // Bars 13-14 (climb): rising staircase into tension peak
  [[0, 2, 4, 6, 8, 10, 12, 14],  [5, 6, 6, 7, 7, 8, 8, 9]],
  [[0, 1, 2, 3, 4, 6, 8, 10, 12, 13, 14], [6, 7, 8, 7, 8, 9, 8, 9, 9, 10, 10]],
  // Bars 15-18 (drop): Hook D anthemic octave-leaping hook!
  [[0, 3, 6, 8, 10, 12, 14, 15], [9, 6, 8, 9, 7, 8, 6, 7]],
  [[0, 3, 6, 8, 10, 12, 14],     [9, 7, 8, 10, 9, 7, 8]],
  [[0, 2, 4, 6, 8, 10, 12, 14, 15], [10, 8, 9, 7, 10, 9, 11, 10, 9]],
  [[0, 3, 6, 8, 10, 12, 14],     [9, 8, 7, 9, 8, 6, 7]],
  // Bars 19-20 (turn): cool-down answer resolving back into bar 1
  [[0, 3, 6, 8, 10, 12, 14],     [6, 5, 4, 6, 5, 4, 3]],
  [[0, 3, 6, 8, 10, 12, 14],     [4, 5, 4, 6, 5, 6, 7]],
];

for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  const [steps, tones] = LEAD_BARS[bar];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const nextStep = i + 1 < steps.length ? steps[i + 1] : 16;
    const gapBeats = (nextStep - step) / 4;
    const dur = Math.min(gapBeats * 0.85, 0.55);
    const vel = sec === "drop" ? 0.98 : sec === "climb" ? 0.94 : 0.88;
    ev(bar * 4 + step / 4, "thread", "bead", "lead", dur, vel, { tone: tones[i] });
  }
}

// 4. CLAPS: take-up lever snap / knot lock on beats 2 & 4 (every bar except bar 14 beat 4 pre-drop hold)
for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  for (const beatInBar of [1, 3]) {
    if (bar === 13 && beatInBar === 3) continue;
    const vel = sec === "drop" ? 1.0 : sec === "slow" || sec === "turn" ? 0.82 : 0.92;
    ev(bar * 4 + beatInBar, "lever", "snap", "clap", 0.25, vel);
  }
}

// 5. STABS: completed stitch & bobbin core flash (3-voice chord stabs)
// Bars 1-4: beat 4 (knot lock); Bars 5-8: beats 2 & 4 (every lock); Bars 9-12 & 15-18: 3+3+2 (steps 0, 6, 12); Bars 19-20: beat 4
for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  let steps: number[] = [];
  if (sec === "slow" || sec === "turn") steps = [12];
  else if (sec === "double") steps = [4, 12];
  else if (sec === "fast") steps = [0, 6, 12];
  else if (sec === "climb") steps = bar === 12 ? [0, 6, 12] : [0, 6, 12];
  else if (sec === "drop") steps = [0, 3, 6, 10, 12];
  for (const s of steps) {
    const dur = sec === "drop" ? 0.45 : sec === "slow" || sec === "turn" ? 0.75 : 0.55;
    const vel = sec === "drop" ? 0.95 : 0.82;
    ev(bar * 4 + s / 4, "seam", "lock-flash", "stab", dur, vel);
  }
}

// 6. HATS: feed dogs & rotary hook metallic ticks
// metal_hat: off-beat 8ths in slow/turn, dense 16ths in double/fast/climb/drop
// open_hat: off-beat 8ths from double through drop (pumping techno lift!)
for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  for (let step = 0; step < 16; step++) {
    if (bar === 13 && step >= 12) continue; // pre-drop hold
    const b = bar * 4 + step / 4;
    if (sec === "slow" || sec === "turn") {
      if (step % 4 === 2) ev(b, "feed-dog", "tick", "hats", 0.12, 0.72);
    } else if (sec === "double") {
      if (step % 2 === 0) ev(b, "feed-dog", "tick", "hats", 0.1, step % 4 === 2 ? 0.85 : 0.55);
      if (step % 4 === 2) ev(b, "hook", "glint", "openhat", 0.35, 0.82);
    } else {
      // fast, climb, drop: full 16th metal hats + off-beat open hats
      ev(b, "feed-dog", "tick", "hats", 0.08, step % 4 === 2 ? 0.9 : step % 2 === 1 ? 0.62 : 0.5);
      if (step % 4 === 2) ev(b, "hook", "glint", "openhat", 0.35, sec === "drop" ? 0.95 : 0.85);
    }
  }
}

// 7. SNARE ROLL: tension disc sparks in climb (bars 13-14: 8ths -> 16ths rising)
for (let step = 0; step < 31; step++) {
  const bar = 12 + Math.floor(step / 16);
  const inBar = step % 16;
  if (bar === 12 && inBar % 2 !== 0) continue; // bar 13: 8ths
  if (bar === 13 && inBar === 15) continue;    // 16th breath right before DROP!
  const prog = step / 30;
  ev(bar * 4 + inBar / 4, "tension", "spark", "snare", 0.16, 0.45 + 0.55 * prog);
}

// 8. PAD: held motor housing glow, one chord per bar
for (let bar = 0; bar < BARS; bar++) {
  const sec = sections.find((s) => bar >= s.fromBar && bar < s.toBar)!.id;
  const vel =
    sec === "drop" ? 0.95 : sec === "climb" ? 0.85 : sec === "fast" ? 0.75 : sec === "double" ? 0.65 : 0.55;
  ev(bar * 4, "motor", "glow", "pad", 3.9, vel);
}

events.sort((a, b) => a.beat - b.beat || a.id.localeCompare(b.id));

// ---------------------------------------------------------------- Per-frame kinematic state
// Camera keyframes: [dist, tilt, tx, ty, yaw]
// Note: frame 0 and frame 960 use the EXACT same pose for seamless loop!
const CAM_CLOSE: [number, number, number, number, number] = [62, 0.26,  1.5,  0.0,  0.50];
const CAM_MID:   [number, number, number, number, number] = [74, 0.28,  2.0,  1.5,  0.40];
const CAM_FAST:  [number, number, number, number, number] = [74, 0.30,  1.0,  1.5,  0.60];
const CAM_CLIMB: [number, number, number, number, number] = [60, 0.24,  0.5,  0.0,  0.46];
const CAM_DROP:  [number, number, number, number, number] = [78, 0.36, -6.0,  1.5,  0.50];

function lerpCam(a: number[], b: number[], t: number): number[] {
  const k = smooth(t);
  return a.map((v, i) => r3(v + (b[i] - v) * k));
}

function camAt(beat: number): number[] {
  if (beat < 14) return CAM_CLOSE.map(r3);
  if (beat < 16) return lerpCam(CAM_CLOSE, CAM_MID, (beat - 14) / 2);
  if (beat < 30) return CAM_MID.map(r3);
  if (beat < 32) return lerpCam(CAM_MID, CAM_FAST, (beat - 30) / 2);
  if (beat < 46) return CAM_FAST.map(r3);
  if (beat < 48) return lerpCam(CAM_FAST, CAM_CLIMB, (beat - 46) / 2);
  if (beat < 56) return lerpCam(CAM_CLIMB, [54, 0.20, 0.5, -0.5, 0.40], (beat - 48) / 8);
  // Bar 15 beat 0 (beat 56): crisp cut to hero wide drop framing!
  if (beat < 72) {
    // subtle dynamic sway during drop while staying wide
    const p = (beat - 56) / 16;
    return [
      r3(CAM_DROP[0] - 2.5 * Math.sin(p * Math.PI)),
      r3(CAM_DROP[1] + 0.03 * Math.sin(p * Math.PI * 2)),
      r3(CAM_DROP[2] + 1.0 * Math.sin(p * Math.PI)),
      r3(CAM_DROP[3]),
      r3(CAM_DROP[4] + 0.08 * Math.sin(p * Math.PI)),
    ];
  }
  // Bars 19-20 (beats 72..80): smooth return to exact frame 0 close-up!
  return lerpCam(CAM_DROP, CAM_CLOSE, (beat - 72) / 7.5);
}

type FrameState = {
  b: number;
  sec: string;
  spm: number;
  s: number;        // continuous stitch count (0 -> 76)
  phase: number;    // 0..1 within current stitch cycle
  hold: boolean;    // true during bar 14 beat 4 pre-drop hold
  heat: number;     // 0..1 motor/casing heat & glow
  neon: number;     // 0..1 overdrive neon embroidery intensity (payoff!)
  gearAngle: number;// rotary drive gear angle (rad), loops cleanly mod 2*pi
  cam: number[];
};

const frames: FrameState[] = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const sec = secAt(b);
  const s = stitchesAt(b);
  const hold = b >= 55 && b < 56;
  // During hold (bar 14 beat 4), needle stays poised near top (phase 0.96) ready to plunge on beat 56!
  const phase = hold ? 0.96 : s - Math.floor(s + 1e-9);
  // Heat climbs smoothly from bar 9, peaks in drop, cools smoothly to 0 by frame 960
  let heat = 0;
  if (b >= 32 && b < 48) heat = 0.25 * smooth((b - 32) / 16);
  else if (b >= 48 && b < 56) heat = 0.25 + 0.55 * smooth((b - 48) / 8);
  else if (b >= 56 && b < 72) heat = 1.0;
  else if (b >= 72) heat = 1.0 - smooth((b - 72) / 6.5);
  // Neon embroidery payoff activates on drop (b=56..72), cools gracefully during bar 19 (b=72..77)
  let neon = 0;
  if (b >= 56 && b < 72) neon = 1.0;
  else if (b >= 72 && b < 77) neon = 1.0 - smooth((b - 72) / 5);
  // Drive gear turns 1/8 revolution per 16th note -> 20 bars * 16 sixteenths / 8 = 40 exact full revolutions!
  const gearAngle = (b * 4) * (Math.PI / 4);

  frames.push({
    b: r3(b),
    sec: sec.id,
    spm: sec.spm,
    s: r3(s),
    phase: r3(phase),
    hold,
    heat: r3(heat),
    neon: r3(neon),
    gearAngle: r3(gearAngle),
    cam: camAt(b),
  });
}

// Verify loop endpoints & stitch count integrity
const endStitches = stitchesAt(BEATS);
if (Math.abs(endStitches - Math.round(endStitches)) > 1e-6) {
  throw new Error(`End stitches not an integer: ${endStitches}`);
}
const f0 = frames[0], fEnd = frames[TOTAL_FRAMES - 1];
console.log(
  `sewing-machine: ${TOTAL_FRAMES} frames (${(TOTAL_FRAMES / FPS).toFixed(1)} s), ${BPM} BPM, ` +
  `${endStitches} stitches, ${events.length} events`,
);
console.log(`loop check: f0 cam=${JSON.stringify(f0.cam)} heat=${f0.heat} neon=${f0.neon} | fEnd cam=${JSON.stringify(fEnd.cam)} heat=${fEnd.heat} neon=${fEnd.neon}`);

const out = {
  version: 1,
  slug: "sewing-machine",
  fps: FPS,
  bpm: BPM,
  framesPerBeat: FPB,
  bars: BARS,
  beatsPerBar: 4,
  totalFrames: TOTAL_FRAMES,
  slowmo: SLOWMO,
  seed: SEED,
  totalStitches: Math.round(endStitches),
  chords: CHORDS,
  chordOfBar: CHORD_OF_BAR,
  sections,
  events,
  frames,
};

mkdirSync("public/sewing-machine", { recursive: true });
writeFileSync("public/sewing-machine/timeline.json", JSON.stringify(out));
console.log("wrote public/sewing-machine/timeline.json");
