// How Deep Can It Go? (E15): a research submarine sinks past its crush depth; its sensors, as sound.
// Plan: docs/plans/submarine.md. Audio: the owner-approved sketch v1 (music/submarine/sketch.py).
//
// Clock: 128.57 BPM at 30 fps = 14 frames a beat. 24 bars = 96 beats = 1344 frames = 44.8 s. Beat is the time
// authority; frame = round(beat x 14). Each chapter's function (y = semitones above Bb3, x = beats) is evaluated here
// per frame for the monitor's graph, and its segment is an event the composer synthesises. Every kick, ping, bolt,
// leak, dent and bubble is an event on the 16th grid. Staged: chosen for sound and drama, not a hull model.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const FPB = 14;
export const BPM = (60 * FPS) / FPB; // 128.571
export const BARS = 24;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1344
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---------------------------------------------------------------- the functions (semitones above Bb3; x in beats)
const PH = [0, 1, 3, 5, 7, 8, 10]; // Bb Phrygian
const deg = (d: number) => 12 * Math.floor(d / 7) + PH[mod(d, 7)];
const glide = (table: (k: number) => number) => (x: number) => {
  const k = Math.floor(x);
  const w = ease((x - k - 0.85) / 0.15);
  return table(k) + (table(k + 1) - table(k)) * w;
};
// DIVING: bar i from x0 steps down the scale a step a beat, from degree 7 - i
const diving = (x0: number, shift = 0) =>
  glide((k) => deg(7 - mod(Math.floor((k - x0) / 4), 4) - mod(k - x0, 4)) + shift);
const pressure = (x: number) => [0, -2, -4, -5][Math.min(3, Math.max(0, Math.floor((x - 16) / 4)))] + 12 * Math.exp(-5 * mod(x, 1));
const alarm = (x: number) => (mod(Math.floor(x * 2), 2) === 0 ? 7 : 8);
const dive = (x: number) => 24 - 48 * (1 - Math.exp(-5 * Math.max(0, x - 64)));
const dent = (x: number) => 12 - 12 * (1 - Math.exp(-8 * mod(x, 1)));

// ---------------------------------------------------------------- chapters
const CHAPTERS = [
  { n: "01", name: "DIVING", from: 0, to: 16, formula: "d(n) = d(n-1) - 1 STEP", words: "IT'S DIVING", range: [-1, 13] },
  { n: "02", name: "PRESSURE", from: 16, to: 32, formula: "p(x) = 12e^(-5 MOD(x,1)) - DEPTH", words: "WATER SQUEEZES IT", range: [-6, 13] },
  { n: "03", name: "BOLTS", from: 32, to: 48, formula: "a(x) = 7 + MOD(FLOOR(2x), 2)", words: "THE BOLTS POP", range: [5, 26] },
  { n: "04", name: "THE LEAKS", from: 48, to: 64, formula: "GAP(n+1) = GAP(n) / 2", words: "IT'S LEAKING", range: [5, 21] },
  { n: "05", name: "CRUSH DEPTH", from: 64, to: 80, formula: "d(x) = 12e^(-8 MOD(x,1))", words: "TOO DEEP", range: [-25, 25] },
  { n: "06", name: "IMPLOSION", from: 80, to: 96, formula: "b(n) = SCALE[n + 1]", words: "IT'S GONE", range: [-1, 26] },
];
const chapterAt = (b: number) => CHAPTERS.findIndex((c) => b >= c.from && b < c.to);
const CRUSH = 64, IMPLODE = 80;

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

// the pedal: the kick flashes the hull lights (3+3+2 while diving, four from the bolts, doubled at crush depth, out
// after the implosion until the last bar); the held sub is the water pressure (every bar but the silence); the sonar
// pings on every bar's 1, even after the sub is gone; the red alarm lamp blinks on the off-beats while it is in danger
for (let bar = 0; bar < BARS; bar++) {
  const b0 = bar * 4;
  const hits = bar < 8 || bar === 23 ? [0, 1.5, 3] : bar < 16 ? [0, 1, 2, 3] : bar < 20 ? [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5] : [];
  for (const h of hits) ev(b0 + h, "kick", "hull-lights", "flash", { durationBeats: 0.4 });
  if (bar < 20 || bar === 23) ev(b0, "sub", "pressure", "hold", { tone: 34, durationBeats: 4 });
  ev(b0, "ping", "sonar", "ping", { tone: 24, durationBeats: 0.75 });
}
for (let b = 32; b < IMPLODE; b++) ev(b + 0.5, "hat", "alarm-lamp", "blink", { velocity: 0.6, durationBeats: 0.1 });
ev(IMPLODE, "kick", "hull-lights", "flash", { durationBeats: 0.4 });

// the function voices, one segment per chapter (the composer holds the synthesis settings per fn)
ev(0, "lead", "depth-line", "diving", { fn: "diving", durationBeats: 16 });
ev(16, "lead", "hull", "pressure", { fn: "pressure", durationBeats: 16 });
ev(32, "lead", "alarm-lamp", "alarm", { fn: "alarm", durationBeats: 32 });
ev(64, "lead", "sub", "dive", { fn: "dive", durationBeats: 1 });
ev(65, "lead", "hull", "dent", { fn: "dent", durationBeats: 15 });
ev(65, "counter", "depth-line", "diving", { fn: "diving_high", durationBeats: 15 });
ev(IMPLODE, "implosion", "sub", "implode", { tone: -24, durationBeats: 2.5 });

// BOLTS: Poisson on the 16th grid, the rate doubling every bar; each pops out of a rivet on the hull
type Pop = { beat: number; x: number; side: number };
const bolts: Pop[] = [];
{
  const r = rng(15);
  for (let s = 32 * 4; s < 48 * 4; s++) {
    const x = s / 4;
    if (r() < 1 - Math.exp((-1.2 * 2 ** ((x - 32) / 4)) / 4)) {
      const n = counters.bolt ?? 0;
      const px = -5 + 10 * r(), side = r() < 0.5 ? -1 : 1;
      ev(x, "bolt", `rivet-${n}`, "pop", { tone: n % 2 ? 19 : 24, durationBeats: 0.04, x: r3(px), y: side });
      bolts.push({ beat: x, x: px, side });
    }
  }
}
// THE LEAKS: the time between spurts halves every bar; each bar a new seam opens a step higher
const SEAMS = [-3.5, 1.5, -0.5, 3.5];
const leaks: { beat: number; seam: number }[] = [];
{
  let x = 48;
  for (const [step, until] of [[0.5, 52], [0.25, 56], [0.125, 60], [0.0625, 64]] as const) {
    while (x < until - 1e-9) {
      const seam = Math.min(3, Math.floor((x - 48) / 4));
      ev(x, "leak", `seam-${seam}`, "spurt", { tone: [12, 15, 17, 19][seam], durationBeats: 0.08, x: SEAMS[seam] });
      leaks.push({ beat: x, seam });
      x += step;
    }
  }
}
// CRUSH DEPTH: the hull dents on every beat (the dent voice's octave drop)
for (let b = 65; b < IMPLODE; b++) ev(b, "dent", "hull", "dent", { tone: 0, durationBeats: 1 });
// IMPLOSION: bubbles rise on the 8ths, one scale step higher each, back up to Bb4 for the first bar
const bubbleBeats: number[] = [];
for (let i = 0; i < 23; i++) {
  const x = IMPLODE + 0.5 + 0.5 * i;
  ev(x, "bubble", `bubble-${i}`, "rise", { tone: deg(i + 1), durationBeats: 0.12, x: r3(-4 + 8 * ((i * 7) % 11) / 11) });
  bubbleBeats.push(x);
}

// ---------------------------------------------------------------- per-frame state
const beatsOf = (i: string) => events.filter((e) => e.instrument === i).map((e) => e.beat).sort((a, b) => a - b);
const kickBeats = beatsOf("kick"), hatBeats = beatsOf("hat"), pingBeats = beatsOf("ping"), dentBeats = beatsOf("dent");
const decayFrom = (list: number[], b: number, rate: number) => {
  let last = -1e9;
  for (const k of list) if (k <= b + 1e-9) last = k; else break;
  return Math.exp(-rate * (b - last));
};
// depth (metres): one 15 m step down on every beat (the diving line), the crush depth (1000 m) on beat 64, then a
// steady slide; the sub is gone at 1240 m
export const CRUSH_M = 1000;
const depthAt = (b: number) => {
  if (b < CRUSH) return 40 + 15 * Math.floor(b) + 15 * ease((b - Math.floor(b)) / 0.4);
  if (b < IMPLODE) return CRUSH_M + 15 * (b - CRUSH);
  return 1240;
};
// hull strength (%): each bolt, each leak spurt and each dent takes some away; 0 at the implosion
const hullAt = (b: number) => {
  if (b >= IMPLODE) return 0;
  const nb = bolts.filter((p) => p.beat <= b + 1e-9).length, nl = leaks.filter((p) => p.beat <= b + 1e-9).length;
  const nd = dentBeats.filter((d) => d <= b + 1e-9).length;
  return Math.max(1, Math.round(100 - (20 * nb) / bolts.length - (35 * nl) / leaks.length - (40 * nd) / 15));
};

const frames: Record<string, unknown>[] = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const ch = chapterAt(b);
  let y: number | null = null, y2: number | null = null;
  if (b < 16) y = diving(0)(b);
  else if (b < 32) y = pressure(b);
  else if (b < 64) y = alarm(b);
  else if (b < 65) y = dive(b);
  else if (b < IMPLODE) { y = dent(b); y2 = diving(64, 12)(b); }
  // the hull creaks: a squeeze on every beat of PRESSURE that springs back (the voice's octave sag)
  const creak = b >= 16 && b < 32 ? Math.exp(-5 * mod(b, 1)) : 0;
  // crush: dents add up beat by beat (0..1), each one a fast squeeze
  const dentsDone = dentBeats.filter((d) => d <= b + 1e-9).length;
  const dentHit = b >= 65 && b < IMPLODE ? Math.exp(-8 * mod(b, 1)) : 0;
  const crush = b < IMPLODE ? dentsDone / 15 : 1;
  const implode = b < IMPLODE ? 0 : clamp01((b - IMPLODE) / 0.25);
  const bolt = bolts.filter((p) => b >= p.beat && b < p.beat + 0.6).map((p) => [r3(p.x), p.side, r3((b - p.beat) / 0.6)]);
  const leakOpen = b < 48 || b >= IMPLODE ? 0 : Math.min(4, Math.floor((b - 48) / 4) + 1);
  const leakHit = leaks.filter((p) => b >= p.beat && b < p.beat + 0.25).map((p) => [p.seam, r3((b - p.beat) / 0.25)]);
  const bub = bubbleBeats.map((x, i) => [i, r3((b - x) / 3)]).filter((p) => p[1] >= 0 && p[1] < 1);
  const heat = b < 16 ? 0.1 : b < 32 ? 0.3 : b < 48 ? 0.55 : b < 64 ? 0.75 : 1;
  let flash = 0;
  if (b >= CRUSH && b < CRUSH + 0.5) flash = 0.8 * (1 - (b - CRUSH) / 0.5);
  if (b >= IMPLODE && b < IMPLODE + 0.5) flash = 1 - (b - IMPLODE) / 0.5;
  if (b >= 95.5) flash = clamp01((b - 95.5) / 0.3);
  if (f < 5) flash = 1 - f / 5;
  // camera: a slow push in to the hull over the dive, closest at crush depth, then a step back for the bubbles
  const cam = b < CRUSH ? { a: "wide", b: "close", t: r3(ease(b / CRUSH)) } : b < IMPLODE ? { a: "close", b: "crush", t: r3(ease((b - CRUSH) / 2)) } : { a: "crush", b: "after", t: r3(ease((b - IMPLODE) / 4)) };
  frames.push({
    b: r3(b), ch, y: y === null ? null : r3(y), y2: y2 === null ? null : r3(y2), depth: Math.round(depthAt(b)), depthF: r3(depthAt(b)),
    hull: hullAt(b), heat, kick: r3(decayFrom(kickBeats, b, 6)), hat: r3(decayFrom(hatBeats, b, 12)),
    ping: r3(clamp01(b - pingBeats.filter((p) => p <= b + 1e-9).slice(-1)[0])), creak: r3(creak), dentHit: r3(dentHit),
    crush: r3(crush), implode: r3(implode), bolts: bolt, leakOpen, leakHit, bubbles: bub, flash: r3(flash), cam,
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
if (!events.every((e) => Math.abs(e.beat * 16 - Math.round(e.beat * 16)) < 1e-6)) throw new Error("event off the 1/16-beat grid");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/submarine", { recursive: true });
writeFileSync("public/submarine/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 15,
  rootHz: 233.08, chapters: CHAPTERS, frames, events,
}));
for (const c of CHAPTERS) console.log(`${c.n} ${c.name.padEnd(12)} bars ${c.from / 4 + 1}-${c.to / 4} | ${c.formula} | ${c.words}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
