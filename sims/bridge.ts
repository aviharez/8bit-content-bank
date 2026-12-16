// Why Bridges Fall (E16): a suspension bridge tears itself apart in the wind; its sensors, as sound.
// Plan: docs/plans/bridge.md. Audio: the owner-approved sketch v1 (music/bridge/sketch.py).
//
// Clock: 150 BPM at 30 fps = 12 frames a beat. 24 bars = 96 beats = 1152 frames = 38.4 s. Beat is the time
// authority; frame = round(beat x 12). Each chapter's function (y = semitones above D4, x = beats) is evaluated here
// per frame for the monitor's graph, and its segment is an event the composer synthesises. The deck's motion is
// written from the same functions, so what it does is what you hear. Staged: chosen for sound and drama, not a
// flutter model.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const FPB = 12;
export const BPM = (60 * FPS) / FPB; // 150
export const BARS = 24;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1152
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------------------------------------------------------------- the functions (semitones above D4; x in beats)
const PD = [0, 1, 4, 5, 7, 8, 10]; // D Phrygian dominant
const deg = (d: number) => 12 * Math.floor(d / 7) + PD[mod(d, 7)];
const glide = (table: (k: number) => number, step = 1) => (x: number) => {
  const u = x / step, k = Math.floor(u);
  const w = ease((u - k - 0.85) / 0.15);
  return table(k) + (table(k + 1) - table(k)) * w;
};
const wind = (x0: number) => glide((k) => deg(mod(Math.floor((k - x0) / 4), 4) + [0, 2, 4, 2][mod(k - x0, 4)]));
const ampAt = (x: number, from: number) => [1, 2, 3, 4][Math.min(3, Math.max(0, Math.floor((x - from) / 4)))];
const swing = glide((k) => deg(Math.round(4 + ampAt(k / 2, 16) * Math.sin((Math.PI * k) / 2))), 0.5);
const twist = glide((k) => deg(7 + (mod(k, 2) === 0 ? 1 : -1) * ampAt(k / 2, 32)), 0.5);
const strain = (x: number) => [0, 4, 7, 12][Math.min(3, Math.max(0, Math.floor((x - 48) / 4)))];
const dive = (x: number) => 24 - 48 * (1 - Math.exp(-5 * Math.max(0, x - 64)));
const fall = (x: number) => [12, 7, 4, 0][Math.min(3, Math.max(0, Math.floor((x - 64) / 4)))] - 14 * mod(x, 1) ** 2;
const ripple = glide((k) => deg([4, 2][mod(k, 2)] - 2 * mod(Math.floor(k / 2), 2)), 0.5);

// ---------------------------------------------------------------- chapters
const CHAPTERS = [
  { n: "01", name: "THE WIND", from: 0, to: 16, formula: "v(x) = -COS(PI x / 2)", words: "THE WIND PICKS UP", range: [-1, 13] },
  { n: "02", name: "THE SWING", from: 16, to: 32, formula: "A(n+1) = A(n) + 1", words: "IT STARTS TO SWING", range: [-1, 19] },
  { n: "03", name: "THE TWIST", from: 32, to: 48, formula: "t(n) = (-1)^n A(n)", words: "NOW IT TWISTS", range: [4, 26] },
  { n: "04", name: "CABLES SNAP", from: 48, to: 64, formula: "GAP(n+1) = GAP(n) / 2", words: "THE CABLES SNAP", range: [-1, 25] },
  { n: "05", name: "COLLAPSE", from: 64, to: 80, formula: "h(t) = h0 - 4.9 t^2", words: "IT'S FALLING", range: [-25, 25] },
  { n: "06", name: "THE RIVER", from: 80, to: 96, formula: "A(n+1) = 0.78 A(n)", words: "INTO THE RIVER", range: [-1, 13] },
];
const chapterAt = (b: number) => CHAPTERS.findIndex((c) => b >= c.from && b < c.to);
const BREAK = 64, SPLASH = 80;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = {
  id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number;
  durationBeats: number; tone?: number; fn?: string; x?: number;
};
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, instrument: string, entityId: string, action: string, extra: Partial<MusicEvent> = {}) {
  counters[instrument] = (counters[instrument] ?? 0) + 1;
  events.push({
    id: `${instrument}-${counters[instrument]}`, beat, frame: frameOf(beat), entityId, action, instrument,
    velocity: 1, durationBeats: 0.25, ...extra,
  });
}

// the wind speed by bar (0..1): it opens the acid filter (the cables' hum) and drives the gust streaks
export const WIND = [0.05, 0.1, 0.15, 0.2, 0.3, 0.35, 0.4, 0.45, 0.55, 0.6, 0.65, 0.7, 0.8, 0.85, 0.9, 0.95,
  1.0, 1.0, 1.0, 1.0, 0.2, 0.1, 0.05, 0.05];

// kick: a gust hits the deck on every beat (the deck dips); doubled in the collapse (a piece falls on the beat,
// splashes on the &); one splash in bar 21; the ripples' rings in bars 22-24
// bass (acid 16ths on e/&/a): the main cables humming, sharper as the wind rises; out in bar 21
for (let bar = 0; bar < BARS; bar++) {
  const b0 = bar * 4;
  if (bar === 20) { ev(b0, "kick", "river", "splash", { durationBeats: 0.25 }); continue; }
  for (let k = 0; k < 4; k++) {
    const action = bar < 16 ? "gust" : bar < 20 ? "fall" : "ring";
    ev(b0 + k, "kick", bar < 16 ? "deck" : bar < 20 ? `piece` : "river", action, { durationBeats: 0.25 });
    if (bar >= 16 && bar < 20) ev(b0 + k + 0.5, "kick", "river", "splash", { durationBeats: 0.25 });
    for (const s of [1, 2, 3]) {
      if (bar >= 16 && bar < 20 && s === 2) continue;
      const b = b0 + k + s / 4;
      ev(b, "bass", "main-cables", "hum", { tone: mod(b, 16) === 15.75 ? 39 : s === 2 ? 50 : 38, velocity: s === 2 ? 1 : 0.8, durationBeats: 0.2 });
    }
  }
}
// hats: the red lamps on the tower tops blink on the off-beats from the twist to the splash
for (let b = 32; b < SPLASH; b++) ev(b + 0.5, "hat", "tower-lamps", "blink", { velocity: 0.6, durationBeats: 0.1 });
// snare roll: the deck shudders (bars 15-16), 8ths then 16ths
for (let s = 0; s < 32; s++) if (s >= 16 || s % 2 === 0) ev(56 + s / 4, "snare", "deck", "shudder", { velocity: r3(0.35 + (0.6 * s) / 32), durationBeats: 0.1 });

// the function voices, one segment per chapter
ev(0, "lead", "deck", "wind", { fn: "wind", durationBeats: 16 });
ev(16, "lead", "deck", "swing", { fn: "swing", durationBeats: 16 });
ev(32, "lead", "deck-edges", "twist", { fn: "twist", durationBeats: 16 });
ev(48, "lead", "hangers", "strain", { fn: "strain", durationBeats: 16 });
ev(64, "lead", "deck", "dive", { fn: "dive", durationBeats: 1 });
ev(65, "lead", "pieces", "fall", { fn: "fall", durationBeats: 15 });
ev(68, "counter", "stubs", "swing_high", { fn: "swing_high", durationBeats: 12 });
ev(81, "lead", "ripples", "ripple", { fn: "ripple", durationBeats: 11 });
ev(92, "lead", "deck", "wind", { fn: "wind_end", durationBeats: 4 });
ev(SPLASH, "splash", "river", "splash", { tone: -24, durationBeats: 2.5 });

// ---------------------------------------------------------------- the bridge
// span 80 units (x -40..40), 30 deck segments, a hanger at each edge of each (60); towers at x = +-40
export const N_SEG = 30;
export const SPAN = 80;
export const segX = (i: number) => -SPAN / 2 + ((i + 0.5) * SPAN) / N_SEG;
// CABLES SNAP: 60 hangers, the gaps halving every bar (4, 8, 16, 32 snaps), in a seeded order
const snapAt: number[] = new Array(N_SEG * 2).fill(1e9);
{
  const order = Array.from({ length: N_SEG * 2 }, (_, i) => i);
  const r = rng(24);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let x = 48, n = 0;
  for (const [step, until] of [[1, 52], [0.5, 56], [0.25, 60], [0.125, 64]] as const) {
    while (x < until - 1e-9) {
      const h = order[n++];
      snapAt[h] = x;
      const bar = Math.min(3, Math.floor((x - 48) / 4));
      ev(x, "snap", `hanger-${h}`, "snap", { tone: [12, 16, 19, 24][bar], durationBeats: 0.05, x: r3(segX(h >> 1)) });
      x += step;
    }
  }
}
// COLLAPSE: the middle breaks on beat 64; one piece is let go on every beat, from the middle outwards, and splashes
// 1.5 beats later (the doubled kick's &). The pieces at each end hang from the towers, then drop with the cables to hit
// the river on 80 (the splash)
export const FALL_BEATS = 1.5;
const FALL_ORDER = [15, 14, 16, 13, 17, 12, 18, 11, 19, 10, 20, 9, 21, 8, 22];
const dropAt: number[] = new Array(N_SEG).fill(1e9);
FALL_ORDER.forEach((i, k) => (dropAt[i] = BREAK + k));
for (let i = 0; i < N_SEG; i++) if (dropAt[i] > 1e8) dropAt[i] = SPLASH - FALL_BEATS; // they hit the river on 80

// ---------------------------------------------------------------- per-frame state
const beatsOf = (i: string) => events.filter((e) => e.instrument === i).map((e) => e.beat).sort((a, b) => a - b);
const kickBeats = beatsOf("kick"), hatBeats = beatsOf("hat"), bassBeats = beatsOf("bass"), snareBeats = beatsOf("snare");
const decayFrom = (list: number[], b: number, rate: number) => {
  let last = -1e9;
  for (const k of list) if (k <= b + 1e-9) last = k; else break;
  return Math.exp(-rate * (b - last));
};
// the deck's sway (units, first mode: up and down over the whole span) and twist (radians, antisymmetric: the two
// halves turn opposite ways), both written from the lead's functions
const swayAt = (b: number) => {
  if (b < 16) return 0.5 * (1 + mod(Math.floor(b / 4), 4) * 0.25) * -Math.cos((Math.PI * b) / 2);
  if (b < 32) return 0.9 * ampAt(b, 16) * Math.sin(Math.PI * b);
  return 3.6 * Math.sin(Math.PI * b);
};
const twistAt = (b: number) => {
  if (b < 32) return 0;
  if (b < 48) return 0.09 * ampAt(b, 32) * Math.sin(2 * Math.PI * b);
  return (0.36 + 0.06 * Math.min(3, Math.floor((b - 48) / 4))) * Math.sin(2 * Math.PI * b);
};

// the camera: what it looks at (x along the span, y up), how far, how high, how far round (0 = side on), and a tilt
type Shot = { x: number; y: number; d: number; el: number; az: number; roll: number };
const KEYS: [number, Shot][] = [
  [0, { x: 0, y: 4, d: 125, el: 0.08, az: 0.42, roll: 0 }],       // THE WIND: the whole bridge at sunset, drifting round
  [16, { x: 0, y: 2, d: 105, el: 0.12, az: 0.3, roll: 0 }],
  [20, { x: -6, y: 0, d: 62, el: 0.2, az: 0.62, roll: 0 }],       // THE SWING: closer, along the deck
  [32, { x: -6, y: 0, d: 62, el: 0.24, az: 0.72, roll: 0 }],
  [35, { x: 0, y: 0, d: 82, el: 0.45, az: 1.36, roll: 0 }],       // THE TWIST: round to look down the deck's length
  [48, { x: 0, y: 0, d: 76, el: 0.42, az: 1.3, roll: 0 }],
  [50, { x: 4, y: 3, d: 72, el: 0.16, az: 0.55, roll: 0.05 }],    // CABLES SNAP: in on the hangers, tilting
  [63, { x: -2, y: 3, d: 62, el: 0.16, az: 0.45, roll: -0.08 }],
  [64, { x: -2, y: 3, d: 62, el: 0.16, az: 0.45, roll: -0.08 }],
  [66, { x: 0, y: -10, d: 150, el: 0.07, az: 0.3, roll: 0 }],      // COLLAPSE: a whip out, then low by the river
  [80, { x: 0, y: -13, d: 138, el: 0.09, az: 0.42, roll: 0 }],
  [81, { x: 0, y: -36, d: 105, el: 0.36, az: 0.35, roll: 0 }],    // THE RIVER: up over the rings
  [92, { x: 0, y: -24, d: 125, el: 0.22, az: 0.42, roll: 0 }],
  [96, { x: 0, y: 4, d: 125, el: 0.08, az: 0.42, roll: 0 }],      // back towards the first shot under the white flash
];
function camAt(b: number) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= b) i++;
  const [b0, k0] = KEYS[i], [b1, k1] = KEYS[i + 1];
  const t = ease((b - b0) / (b1 - b0));
  const out = {} as Shot;
  for (const key of Object.keys(k0) as (keyof Shot)[]) out[key] = k0[key] + (k1[key] - k0[key]) * t;
  if (b >= 64 && b < 80) out.roll = 0.05 * Math.sin((Math.PI * (b - 64)) / 2); // the collapse: a slow rock
  return out;
}

const frames: Record<string, unknown>[] = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const ch = chapterAt(b);
  let y: number | null = null, y2: number | null = null;
  if (b < 16) y = wind(0)(b);
  else if (b < 32) y = swing(b);
  else if (b < 48) y = twist(b);
  else if (b < 64) y = strain(b);
  else if (b < 65) y = dive(b);
  else if (b < 80) { y = fall(b); if (b >= 68) y2 = swing(b - 48) + 12; }
  else if (b >= 81 && b < 92) y = ripple(b);
  else if (b >= 92) y = wind(92)(b);
  const bar = Math.min(BARS - 1, Math.floor(b / 4));
  const snapped = snapAt.filter((s) => s <= b + 1e-9).length;
  const fallen = dropAt.filter((s) => s <= b + 1e-9).length;
  let flash = 0;
  if (b >= BREAK && b < BREAK + 0.5) flash = 0.8 * (1 - (b - BREAK) / 0.5);
  if (b >= SPLASH && b < SPLASH + 0.4) flash = 0.6 * (1 - (b - SPLASH) / 0.4);
  if (b >= 95.5) flash = clamp01((b - 95.5) / 0.3);
  if (f < 5) flash = 1 - f / 5;
  const cam = camAt(b);
  // ripple rings: one on every kick from bar 21 (the big one at 80), each spreading for 4 beats
  const rings = kickBeats.filter((k) => k >= SPLASH && b >= k && b < k + 4).map((k) => [r3(k), r3((b - k) / 4)]);
  frames.push({
    b: r3(b), ch, y: y === null ? null : r3(y), y2: y2 === null ? null : r3(y2),
    windKmh: Math.round(20 + 110 * WIND[bar]), wind: WIND[bar],
    sway: r3(b < BREAK ? swayAt(b) : 3.6 * Math.sin(Math.PI * b) * Math.max(0, 1 - (b - BREAK) / 2)),
    twist: r3(b < BREAK ? twistAt(b) : 0),
    swayM: Math.round(10 * Math.abs(b < 16 ? 0.75 : b < 32 ? 1.35 * ampAt(b, 16) : 5.4)) / 10,
    snapped, cablesLeft: N_SEG * 2 - snapped, fallen, deckLeft: Math.round((100 * (N_SEG - fallen)) / N_SEG),
    kick: r3(decayFrom(kickBeats, b, 6)), hat: r3(decayFrom(hatBeats, b, 12)), hum: r3(decayFrom(bassBeats, b, 16)),
    shudder: r3(b >= 56 && b < 64 ? decayFrom(snareBeats, b, 14) : 0), rings, flash: r3(flash),
    cam: Object.fromEntries(Object.entries(cam).map(([k, v]) => [k, r3(v)])),
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
if (!events.every((e) => Math.abs(e.beat * 16 - Math.round(e.beat * 16)) < 1e-6)) throw new Error("event off the 1/16-beat grid");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/bridge", { recursive: true });
writeFileSync("public/bridge/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 24,
  rootHz: 293.66, chapters: CHAPTERS, wind: WIND, nSeg: N_SEG, span: SPAN, snapAt, dropAt, fallBeats: FALL_BEATS,
  frames, events,
}));
for (const c of CHAPTERS) console.log(`${c.n} ${c.name.padEnd(12)} bars ${c.from / 4 + 1}-${c.to / 4} | ${c.formula} | ${c.words}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
