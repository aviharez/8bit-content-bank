// How a Dam Breaks: its last 38 seconds, as math. Plan: docs/plans/dam-break.md.
//
// Clock: 150 BPM at 30 fps = 12 frames a beat. 24 bars = 96 beats = 1152 frames = 38.4 s. Beat is the time
// authority; frame = round(beat x 12). The functions are the score: each chapter's function is evaluated here per
// frame for the monitor's graph, and its segment is an event the composer synthesises (y = semitones above F3,
// x = beats). Every drip, spurt, kick and burst is an event on the 16th grid. Staged: chosen for sound and drama.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 150;
export const FPB = 12;
export const BARS = 24;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1152
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------------------------------------------------------------- the functions (semitones above F3; x in beats)
const F_PHRYGIAN = [0, 1, 3, 5, 7, 8, 10, 12];
const pressure = (x: number) => 12 * Math.exp(-6 * mod(x, 0.5)) - 12;
const waterLevel = (x: number) => {
  const raw = 12 * (1 - Math.exp(-mod(x, 4) / 1.5));
  let s = 0;
  for (const v of F_PHRYGIAN) if (v <= raw) s = v;
  return s;
};
const siren = (x: number) => 9.5 - 2.5 * Math.cos(Math.PI * x);
const sirenHigh = (x: number) => 15.5 - 3.5 * Math.cos(Math.PI * x);
const dive = (x: number) => 24 - 48 * (1 - Math.exp(-5 * Math.max(0, x - 64)));
const groan = (x: number) => -12 + 0.5 * (1 - Math.cos((Math.PI * x) / 2));
const pulseEnv = (x: number) => 0.55 + 0.45 * Math.exp(-5 * mod(x, 0.5));

// ---------------------------------------------------------------- chapters
const CHAPTERS = [
  { n: "01", name: "PRESSURE", from: 0, to: 16, formula: "p(x) = 12e^(-6 MOD(x,1/2)) - 12", words: "THE WATER PUSHES", range: [-13, 1] },
  { n: "02", name: "SEEPAGE", from: 16, to: 32, formula: "RATE(x) = 2 * 2^(x/4) DROPS/BEAT", words: "IT'S LEAKING", range: [-13, 26] },
  { n: "03", name: "WATER LEVEL", from: 32, to: 48, formula: "h(x) = 12(1 - e^(-x/1.5))", words: "IT KEEPS RISING", range: [-1, 13] },
  { n: "04", name: "THE GAPS", from: 48, to: 60, formula: "GAP(n+1) = GAP(n) / 2", words: "THE LEAKS JOIN UP", range: [-1, 26] },
  { n: "05", name: "SILENCE", from: 60, to: 64, formula: "GAP = 0", words: "IT GOES QUIET", range: [-13, -10] },
  { n: "06", name: "BREACH", from: 64, to: 80, formula: "s(x) = 9.5 - 2.5 COS(PI x)", words: "IT BROKE", range: [-25, 25] },
  { n: "07", name: "THE FLOOD", from: 80, to: 96, formula: "s(x) = 15.5 - 3.5 COS(PI x)", words: "RUN!", range: [-13, 20] },
];
const chapterAt = (b: number) => CHAPTERS.findIndex((c) => b >= c.from && b < c.to);
const BREACH = 64; // beat of the burst
const BREAK = [60, 64];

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
  durationBeats: number; tone?: number; fn?: string; x?: number; y?: number;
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

// the pedal: kick every beat (+ the "and" of odd beats in the breach), sub per bar, hats on the off-beats from bar 5
for (let b = 0; b < BEATS; b++) {
  if (b >= BREAK[0] && b < BREAK[1]) continue;
  ev(b, "kick", "crest-lamps", "flash", { durationBeats: 1 });
  if (b >= BREACH && b % 2 === 1) ev(b + 0.5, "kick", "crest-lamps", "flash", { velocity: 0.85, durationBeats: 0.5 });
  if (b >= 16) ev(b + 0.5, "hat", "tower-strobe", "blink", { velocity: 0.6, durationBeats: 0.1 });
}
for (let bar = 0; bar < BARS; bar++) if (bar !== 15) ev(bar * 4, "sub", "dam", "hold", { durationBeats: 4, tone: 29 });

// the function voices, one segment per chapter (the composer holds the synthesis settings per fn)
ev(0, "function", "face", "pressure", { fn: "pressure", durationBeats: 32 });
ev(32, "function", "gauge", "water_level", { fn: "water_level", durationBeats: 16 });
ev(60, "groan", "crack", "groan", { fn: "groan", durationBeats: 4 });
ev(64, "function", "wall", "dive", { fn: "dive", durationBeats: 1 });
ev(65, "function", "torrent", "pressure", { fn: "pressure_loud", durationBeats: 31 });
ev(64, "siren", "siren-lamps", "wail", { fn: "siren", durationBeats: 16 });
ev(80, "siren", "siren-lamps", "wail", { fn: "siren_high", durationBeats: 16 });

// SEEPAGE: Poisson drips, rate 2 * 2^(x/4) per beat, on the 16th grid; each is a spurt from a crack on the face
type Spurt = { beat: number; x: number; y: number; big: number };
const spurts: Spurt[] = [];
{
  const r = rng(67);
  for (let step = 16 * 4; step < 32 * 4; step++) {
    const x = step / 4;
    if (r() < 1 - Math.exp((-2 * 2 ** ((x - 16) / 4)) / 4)) {
      const n = counters.drip ?? 0;
      const tone = n % 3 ? 24 : 19;
      const px = -8 + 16 * r(), py = 3 + 7 * r();
      ev(x, "drip", `crack-${n}`, "spurt", { tone, x: r3(px), y: r3(py), durationBeats: 0.06 });
      spurts.push({ beat: x, x: px, y: py, big: 0 });
    }
  }
}
// THE GAPS: one crack, the time between spurts halves every bar: 1/2, 1/4, 1/8, then 1/16 in the last beat
const CRACK = { x: 0.5, y: 5.5 };
{
  let x = 48;
  for (const [step, until] of [[0.5, 52], [0.25, 56], [0.125, 59], [0.0625, 60]] as const) {
    while (x < until - 1e-9) {
      ev(x, "gap", "main-crack", "spurt", { tone: x >= 59 ? 24 : 12, x: CRACK.x, y: CRACK.y, durationBeats: 0.09 });
      spurts.push({ beat: x, x: CRACK.x, y: CRACK.y, big: 1 });
      x += step;
    }
  }
}
ev(62, "last-drip", "main-crack", "drop", { tone: 24, x: CRACK.x, y: CRACK.y, durationBeats: 0.12 });
// THE FLOOD: drips echo as debris splashing in the flood, on F only
const splashes: { beat: number; x: number; z: number }[] = [];
{
  const r = rng(7);
  for (let step = 80 * 4; step < 96 * 4; step++) {
    const x = step / 4;
    if (r() < 1 - Math.exp((-2 * 2 ** ((x - 80) / 4)) / 4)) {
      const n = counters.echo ?? 0;
      const px = -4 + 8 * r(), pz = 8 + 30 * r();
      ev(x, "echo", `debris-${n}`, "splash", { tone: n % 2 ? 24 : 36, x: r3(px), y: r3(pz), durationBeats: 0.06 });
      splashes.push({ beat: x, x: px, z: pz });
    }
  }
}

// ---------------------------------------------------------------- per-frame state
const kickBeats = events.filter((e) => e.instrument === "kick").map((e) => e.beat);
const hatBeats = events.filter((e) => e.instrument === "hat").map((e) => e.beat);
const decayFrom = (list: number[], b: number, rate: number) => {
  let last = -1e9;
  for (const k of list) if (k <= b + 1e-9) last = k; else break;
  return Math.exp(-rate * (b - last));
};
// the reservoir: the base creeps up bar by bar in WATER LEVEL, each bar surges with the step function
const baseLevel = (b: number) => {
  if (b < 32) return 0.8;
  if (b < 48) return 0.8 + 0.035 * Math.floor((b - 32) / 4) + 0.035 * ((b - 32) % 4) / 4;
  if (b < BREACH) return 0.94;
  return 0.94 - 0.34 * ease((b - BREACH) / 20);
};

const gapTotal = events.filter((e) => e.instrument === "gap").length;
const frames: Record<string, unknown>[] = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const ch = chapterAt(b);
  // the graph's traces
  let y: number | null = null, y2: number | null = null;
  if (b < 32) y = pressure(b);
  else if (b < 48) y = waterLevel(b);
  else if (b < 60) y = null; // the gaps chapter draws only its spikes
  else if (b < 64) y = groan(b);
  else if (b < 65) y = dive(b);
  else y = pressure(b);
  if (b >= 64) y2 = b < 80 ? siren(b) : sirenHigh(b);
  const surge = b >= 32 && b < 48 ? waterLevel(b) / 12 : 0;
  const level = baseLevel(b) + 0.05 * surge;
  const throbOn = b < 32 || b >= 65;
  const throb = throbOn ? (pulseEnv(b) - 0.55) / 0.45 : 0;
  // escalation 0 (calm) .. 1 (red)
  const heat = b < 16 ? 0.15 : b < 32 ? 0.3 : b < 48 ? 0.5 : b < 64 ? 0.75 : 1;
  // spurts in flight: [x, y, age 0..1, big]
  const live = spurts.filter((s) => b >= s.beat && b < s.beat + 0.75).map((s) => [r3(s.x), r3(s.y), r3((b - s.beat) / 0.75), s.big]);
  if (b >= 62 && b < 62.9) live.push([CRACK.x, CRACK.y, r3((b - 62) / 0.9), 2]);
  const splash = splashes.filter((s) => b >= s.beat && b < s.beat + 0.5).map((s) => [r3(s.x), r3(s.z), r3((b - s.beat) / 0.5)]);
  // the main crack grows with each gap spurt, then opens through the silence
  const gapsDone = events.filter((e) => e.instrument === "gap" && e.beat <= b + 1e-9).length;
  const crack = b < 48 ? 0 : b < 60 ? 0.15 + 0.55 * (gapsDone / gapTotal) : b < 64 ? 0.7 + 0.3 * ease((b - 60) / 4) : 1;
  const burst = b < BREACH ? 0 : clamp01((b - BREACH) / 2.5);
  const flood = b < BREACH ? 0 : ease((b - BREACH) / 6);
  const townDark = b >= BREACH + 5.5 ? 1 : 0;
  const sirenV = y2 === null ? 0 : (b < 80 ? (y2 - 7) / 5 : (y2 - 12) / 7);
  // white: the burst flash, the loop flash (last half beat up, first 5 frames down)
  let flash = 0;
  if (b >= BREACH && b < BREACH + 0.5) flash = 1 - (b - BREACH) / 0.5;
  if (b >= 95.5) flash = clamp01((b - 95.5) / 0.3); // fully white for the last 2 frames, like frame 0
  if (f < 5) flash = 1 - f / 5;
  const dark = b >= 60 && b < 64 ? ease((b - 60) / 0.5) * (1 - ease((b - 63.5) / 0.5)) : 0;
  // camera: slow push in over the build, a step back at the burst to show the flood reaching the town
  const cam = b < 64
    ? { a: "wide", b: "close", t: r3(ease(b / 64)) }
    : { a: "close", b: "flood", t: r3(ease((b - 64) / 6)) };
  // countdown to the breach (seconds)
  const left = Math.max(0, (BREACH - b) * (60 / BPM));
  frames.push({
    b: r3(b), ch, y: y === null ? null : r3(y), y2: y2 === null ? null : r3(y2), level: r3(level), surge: r3(surge),
    throb: r3(throb), heat, kick: r3(decayFrom(kickBeats, b, 6)), hat: r3(decayFrom(hatBeats, b, 12)), spurts: live,
    splash, crack: r3(crack), burst: r3(burst), flood: r3(flood), townDark, siren: r3(clamp01(sirenV)), flash: r3(flash),
    dark: r3(dark), cam, left: r3(left), water: Math.round(level * 100),
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
if (!events.every((e) => Math.abs(e.beat * 16 - Math.round(e.beat * 16)) < 1e-6)) throw new Error("event off the 1/16-beat grid");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/dam-break", { recursive: true });
writeFileSync("public/dam-break/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 67,
  rootHz: 174.61, chapters: CHAPTERS, frames, events,
}));
for (const c of CHAPTERS) console.log(`${c.n} ${c.name.padEnd(12)} bars ${c.from / 4 + 1}-${c.to / 4} | ${c.formula} | ${c.words}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
