// Will It Fall? A tower in an earthquake, its sensors as sound (E14). Plan: docs/plans/earthquake.md.
//
// Clock: 1800/13 = 138.46 BPM at 30 fps = 13 frames a beat. 24 bars = 96 beats = 1248 frames = 41.6 s. Beat is the
// time authority; frame = round(beat x 13). The functions are the score: the two pens of the chart recorder draw the
// same functions the two voices play (y = semitones above C4, x = beats), and every thump, rattle and jolt is an event
// on the 16th grid. Staged: the motions are chosen for sound and drama, not a structural model of a real tower.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 1800 / 13;
export const FPB = 13;
export const BARS = 24;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1248
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------------------------------------------------------------- the functions (same as music/earthquake/compose.py)
type Pair = [number, number];
/** One lean per beat: even beats take the first tone, odd beats the second; rest, then glide in the last 15 %. */
function steps(pairs: Pair[], x0: number) {
  const table = (k: number) => {
    const p = pairs[Math.max(0, Math.min(pairs.length - 1, Math.floor((k - x0) / 4)))];
    return mod(k, 2) === 0 ? p[0] : p[1];
  };
  return (x: number) => {
    const k = Math.floor(x);
    const w = ease((x - k - 0.85) / 0.15);
    return table(k) + (table(k + 1) - table(k)) * w;
  };
}
const tremor = (x: number) => { const k = Math.floor(x * 4 + 1e-9); return mod(k, 4) === 0 ? 7 : mod(k, 2) === 0 ? 1 : 0; };
const SWAY: Pair[] = [[3, 0], [7, -5], [8, -4], [12, -12]];
const SHRINK: Pair[] = [[12, -12], [8, -4], [7, -5], [3, 0]];
const BIG: Pair[] = [[12, -12], [8, -4], [7, -5], [12, -12]];
// the ball, always a consonance under the tower: C3 under its top tone; Eb3 under Ab3, C4 under G3, G3 under C4
const AGAINST: Record<string, Pair> = { "12,-12": [-12, 0], "8,-4": [-12, -9], "7,-5": [-12, 0], "3,0": [-12, -5] };
const against = (ps: Pair[]) => ps.map((p) => AGAINST[p.join(",")]);
const dive = (x: number) => 24 - 48 * (1 - Math.exp(-5 * Math.max(0, x - 64)));
// the fall: the top half drops like a stone, h(t) = h0 - g t^2 / 2 over two beats, C5 down to C2
const fall = (x: number) => 12 - 36 * ((x - 80) / 2) ** 2;
// the ball's cables snap: it drops from its last tone down three octaves in a beat
const ballDrop = (x: number) => -12 - 36 * (1 - Math.exp(-4 * (x - SNAP)));
const SNAP = 76, FALL = 80, CRASH = 82;
const towerY = (x: number): number | null => {
  if (x < 16) return tremor(x);
  if (x < 32) return steps(SWAY, 16)(x);
  if (x < 48) return steps(SHRINK, 32)(x);
  if (x < 64) return 0; // AFTERSHOCKS: the pens rest; the jolts write spikes
  if (x < 65) return dive(x);
  if (x < FALL) return steps(BIG, 64)(x);
  if (x < CRASH) return fall(x);
  if (x < 92) return null; // the floors give way one by one (blips)
  return tremor(x); // the ground still hums: the opening comes back into bar 1
};
const ballY = (x: number): number | null => {
  if (x >= 32 && x < 48) return steps(against(SHRINK), 32)(x);
  if (x >= 64 && x < SNAP) return steps(against(BIG), 64)(x);
  if (x >= SNAP && x < SNAP + 1) return ballDrop(x);
  return null;
};

// ---------------------------------------------------------------- chapters
const CHAPTERS = [
  { n: "1", name: "TREMOR", from: 0, to: 16, formula: "y = 7,0,1,0 ON EACH 16TH", words: "THE GROUND HUMS", mag: 3.1 },
  { n: "2", name: "SWAY", from: 16, to: 32, formula: "s(x) = A COS(PI x), A GROWS", words: "THE TOWER SWAYS", mag: 5.4 },
  { n: "3", name: "THE DAMPER", from: 32, to: 48, formula: "d(x) = -s(x), A SHRINKS", words: "THE BALL PUSHES BACK", mag: 5.4 },
  { n: "4", name: "AFTERSHOCKS", from: 48, to: 64, formula: "GAP(n+1) = GAP(n) / 2", words: "IT'S NOT OVER", mag: 4.2 },
  { n: "5", name: "THE BIG ONE", from: 64, to: 76, formula: "s(x) = 12 COS(PI x)", words: "HOLD ON", mag: 7.9 },
  { n: "6", name: "SNAP", from: 76, to: 80, formula: "PULL > CABLE", words: "THE CABLES SNAP", mag: 7.9 },
  { n: "7", name: "COLLAPSE", from: 80, to: 92, formula: "h(t) = h0 - g t^2 / 2", words: "IT'S COMING DOWN", mag: 7.9 },
  { n: "8", name: "DUST", from: 92, to: 96, formula: "y = 7,0,1,0 ON EACH 16TH", words: "IT FELL", mag: 7.9 },
];
const chapterAt = (b: number) => CHAPTERS.findIndex((c) => b >= c.from && b < c.to);
const BIG_ONE = 64;

// ---------------------------------------------------------------- seeded randomness (mulberry32)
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

// the pedal: the ground thumps on every beat (+ a pickup before every odd beat in the big one); the desk rattles on
// every off-beat (the rumble); the tower's red warning lamp blinks on the off-beats from bar 5
// the collapse (beats 82-92) silences the pedal: only the floors are heard; the ground's hum comes back for the loop.
// The warning lamp falls with the top half (beat 80).
const PEDAL_OFF = (b: number) => b >= 82 && b < 92;
for (let b = 0; b < BEATS; b++) {
  if (!PEDAL_OFF(b)) ev(b, "kick", "ground", "thump", { durationBeats: 0.5 });
  if (b >= BIG_ONE && b < 80 && b % 2 === 0) ev(b + 0.75, "kick", "ground", "thump", { velocity: 0.8, durationBeats: 0.25 });
  if (!PEDAL_OFF(b)) ev(b + 0.5, "rumble", "desk", "rattle", { durationBeats: 0.45, tone: 24 });
  if (b >= 16 && b < 80) ev(b + 0.5, "hat", "warning-lamp", "blink", { velocity: 0.6, durationBeats: 0.1 });
}
// the two voices, one segment per chapter (the composer holds the synthesis settings per fn)
ev(0, "tower", "pen-red", "tremor", { fn: "tremor", durationBeats: 16 });
ev(16, "tower", "pen-red", "sway", { fn: "sway", durationBeats: 16 });
ev(32, "tower", "pen-red", "shrink", { fn: "shrink", durationBeats: 16 });
ev(64, "tower", "pen-red", "dive", { fn: "dive", durationBeats: 1 });
ev(65, "tower", "tower", "big", { fn: "big", durationBeats: 15 });
ev(80, "tower", "top-half", "fall", { fn: "fall", durationBeats: 2 });
ev(92, "tower", "ground", "tremor", { fn: "tremor_end", durationBeats: 4 });
ev(32, "damper", "ball", "against", { fn: "against_shrink", durationBeats: 16 });
ev(64, "damper", "ball", "against", { fn: "against_big", durationBeats: 12 });
ev(76, "damper", "ball", "drop", { fn: "ball_drop", durationBeats: 1 });
ev(76, "snap", "cables", "snap", { tone: 36, durationBeats: 0.15 });
ev(82, "crash", "top-half", "crash", { tone: -24, durationBeats: 1 });
// the floors pancake from the break down: 8ths, then 16ths, then 32nds, each one step lower (C Phrygian)
const PHRYG = [0, 1, 3, 5, 7, 8, 10];
const LOWER_FLOORS = 28;
const floorBeats: number[] = [];
{
  let x = CRASH;
  for (const [step, until] of [[0.5, 86], [0.25, 90], [0.125, 90.5]] as const) {
    while (x < until - 1e-9) { floorBeats.push(x); x += step; }
  }
  floorBeats.forEach((x, i) => {
    const deg = 13 - i; // from Bb4 down, one scale step a floor, to C1
    const tone = 12 * Math.floor(deg / 7) + PHRYG[mod(deg, 7)] - 12;
    ev(x, "floor", `floor-${LOWER_FLOORS - i}`, "pancake", { tone, durationBeats: 0.08 });
  });
}

// SWAY: the city's windows rattle (Poisson on the 16th grid, growing with the sway); each lights one window
const rattles: { beat: number; win: number }[] = [];
{
  const r = rng(14);
  for (let s = 16 * 4; s < 32 * 4; s++) {
    const x = s / 4;
    if (r() < 1 - Math.exp((-1.5 * 2 ** ((x - 16) / 4)) / 4)) {
      const n = counters.rattle ?? 0;
      const win = Math.floor(r() * 64);
      ev(x, "rattle", `window-${win}`, "rattle", { tone: n % 3 ? 19 : 16, durationBeats: 0.04, x: win });
      rattles.push({ beat: x, win });
    }
  }
}
// AFTERSHOCKS: the time between jolts halves every bar: 1/2, 1/4, 1/8, 1/16, straight into the big one
{
  let x = 48;
  for (const [step, until] of [[0.5, 52], [0.25, 56], [0.125, 60], [0.0625, 64]] as const) {
    while (x < until - 1e-9) {
      ev(x, "jolt", "ground", "jolt", { tone: x >= 63 ? 24 : 12, durationBeats: 0.09 });
      x += step;
    }
  }
}

// ---------------------------------------------------------------- per-frame state
const beatsOf = (i: string) => events.filter((e) => e.instrument === i).map((e) => e.beat).sort((a, b) => a - b);
const kickBeats = beatsOf("kick"), rumbleBeats = beatsOf("rumble"), hatBeats = beatsOf("hat"), joltBeats = beatsOf("jolt");
const decayFrom = (list: number[], b: number, rate: number) => {
  let last = -1e9;
  for (const k of list) if (k <= b + 1e-9) last = k; else break;
  // the loop: the last beat's hits carry over into frame 0
  if (last < -1e8 && list.length) last = list[list.length - 1] - BEATS;
  return Math.exp(-rate * (b - last));
};
// how far the tower leans (-1..1), a smooth swing that reaches its side on every beat (the note arrives there too)
const SWAY_AMP = [0.15, 0.5, 0.5, 1], SHRINK_AMP = [1, 0.5, 0.5, 0.15];
const leanAmp = (b: number) => {
  const bar = (x0: number, a: number[]) => a[Math.min(3, Math.floor((b - x0) / 4))];
  if (b < 16) return 0;
  if (b < 32) return bar(16, SWAY_AMP);
  if (b < 48) return bar(32, SHRINK_AMP);
  if (b < 64) return 0.1;
  return 1;
};
// the ball swings against the lean once it is free (THE DAMPER on); it takes over the energy the tower loses
const ballAmp = (b: number) => {
  if (b < 32) return 0;
  if (b < 48) return 0.4 + 0.15 * Math.floor((b - 32) / 4);
  if (b < 64) return 0.15;
  return 1;
};
const smoothAmp = (amp: (b: number) => number, b: number) => {
  // ease each bar's step over a beat so the swing never jumps
  const k = Math.floor(b / 4) * 4;
  return amp(k - 0.01) + (amp(b) - amp(k - 0.01)) * ease((b - k) / 1);
};

const frames: Record<string, unknown>[] = [];
const jr = rng(99);
const joltDir = joltBeats.map(() => (jr() < 0.5 ? -1 : 1));
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const ch = chapterAt(b);
  const kick = decayFrom(kickBeats, b, 7), rumble = decayFrom(rumbleBeats, b, 10), hat = decayFrom(hatBeats, b, 12);
  let ji = -1;
  for (let i = 0; i < joltBeats.length; i++) if (joltBeats[i] <= b + 1e-9) ji = i;
  const jolt = ji < 0 ? 0 : Math.exp(-14 * (b - joltBeats[ji]));
  // the tower's lean: a tremor jitter in bars 1-4, then the swing; it stops leaning once it breaks
  let lean = smoothAmp(leanAmp, b) * Math.cos(Math.PI * b);
  if (b < 16) lean = 0.03 * (tremor(b) - 2) / 5;
  if (b >= 48 && b < 64 && ji >= 0) lean += 0.12 * jolt * joltDir[ji];
  if (b >= FALL) lean = 1 - ease((b - FALL) / 2);
  // the ball: swings against the lean until the cables snap, then flies out on its swing and drops to the street
  const ball = b < SNAP ? -smoothAmp(ballAmp, b) * Math.cos(Math.PI * b) : -1;
  const ballFree = b < SNAP ? 0 : r3(b - SNAP); // beats since the snap
  // the zoom: through the window to the tower over two beats from the big one
  const zoom = b < BIG_ONE ? 0 : ease((b - BIG_ONE) / 2);
  // the pull back to watch the top half fall (from the last beat before the break)
  const pull = ease((b - (FALL - 1)) / 2.5);
  // the top half tips over from the break (0..1 of 90 degrees, accelerating like the fall), gone after the crash
  const topFall = b < FALL ? 0 : b < CRASH ? ((b - FALL) / 2) ** 2 : 1;
  const floorsDone = floorBeats.filter((x) => x <= b + 1e-9).length;
  const lastFloor = floorsDone ? floorBeats[floorsDone - 1] : -1;
  const floorHit = floorsDone ? Math.exp(-12 * (b - lastFloor)) : 0;
  // dust: a puff at the crash, building with every floor, settling over the last bar
  const dust = b < CRASH ? 0 : Math.min(1, 0.35 + 0.65 * floorsDone / LOWER_FLOORS) * (b < 92 ? 1 : 1 - 0.3 * ease((b - 92) / 4));
  // how hard the view shakes (integer pixels), driven by the thumps, the jolts, the crash and the floors
  const shakeK = [0.6, 1, 1, 1, 3, 3.5, 2, 1][ch];
  let sy = Math.round(shakeK * 1.6 * kick);
  let sx = ji >= 0 && b < 64 ? Math.round(3 * jolt * joltDir[ji]) : ch >= 4 && ch <= 5 ? Math.round(2 * kick * (Math.floor(b) % 2 ? 1 : -1)) : 0;
  if (b >= CRASH && b < 92) { sy += Math.round(3 * floorHit); sx += Math.round(2 * floorHit * (floorsDone % 2 ? 1 : -1)); }
  if (b >= CRASH && b < CRASH + 1) sy += Math.round(6 * Math.exp(-6 * (b - CRASH)));
  // the city loses power at the big one (window by window); in the dust what's left flickers with the tremor
  let power = b < BIG_ONE ? 1 : b < CRASH ? 0.4 : 0.15;
  if (b >= 92) power = tremor(b) >= 1 ? 0.35 : 0.1;
  const mag = ch === 3 && ji >= 0 ? 4.2 + 1.6 * (ji / (joltBeats.length - 1)) : CHAPTERS[ch].mag;
  const lit = rattles.filter((r) => b >= r.beat && b < r.beat + 0.5).map((r) => [r.win, r3((b - r.beat) / 0.5)]);
  // white: the big one, the crash, the loop (last half beat up, first 5 frames down)
  let flash = 0;
  if (b >= BIG_ONE && b < BIG_ONE + 0.5) flash = 1 - (b - BIG_ONE) / 0.5;
  if (b >= CRASH && b < CRASH + 0.4) flash = 0.7 * (1 - (b - CRASH) / 0.4);
  if (b >= 95.5) flash = clamp01((b - 95.5) / 0.3);
  if (f < 5) flash = 1 - f / 5;
  frames.push({
    b: r3(b), ch, y: towerY(b) === null ? null : r3(towerY(b)!), y2: ballY(b) === null ? null : r3(ballY(b)!), lean: r3(lean),
    ball: r3(ball), ballFree, kick: r3(kick), rumble: r3(rumble), hat: r3(hat), jolt: r3(jolt), sx, sy, power: r3(power),
    mag: r3(mag), lit, flash: r3(flash), zoom: r3(zoom), pull: r3(pull), topFall: r3(topFall), floorsLeft: LOWER_FLOORS - floorsDone,
    floorHit: r3(floorHit), dust: r3(dust),
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
if (!events.every((e) => Math.abs(e.beat * 16 - Math.round(e.beat * 16)) < 1e-6)) throw new Error("event off the 1/16-beat grid");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/earthquake", { recursive: true });
writeFileSync("public/earthquake/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 14,
  rootHz: 261.63, chapters: CHAPTERS, frames, events,
}));
for (const c of CHAPTERS) console.log(`${c.n} ${c.name.padEnd(12)} bars ${c.from / 4 + 1}-${c.to / 4} | ${c.formula} | ${c.words}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
