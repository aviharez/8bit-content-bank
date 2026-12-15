// What Stops a Falling Lift? A glass lift's 4 cables snap; the governor, the red rope and the safety wedges stop it.
// Plan: docs/plans/elevator.md.
//
// Clock: 128.57 BPM (1800/14) at 30 fps = 14 frames a beat (an 8th = 7 frames). 20 bars = 80 beats = 1120 frames
// = 37.3 s. Beat is the time authority; frame = round(beat x 14). Staged mechanics (entertainment rules): the car's
// motion is built from the times the red rope's white stripes pass the governor's jaw (one lead note per stripe), so
// the car, the rope, the governor wheel (a quarter turn per stripe) and the hook move together. Every catch, snap and
// spark is a keyframe on the grid.
import { mkdirSync, writeFileSync } from "node:fs";
import { FLOOR_Y, STRIPE } from "../src/videos/elevator/geom";

export const FPS = 30;
export const BPM = 1800 / 14;
export const FPB = 14;
export const BARS = 20;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1120
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

// D Aeolian. D is in every chord, so the 909 tuned near D is always a chord tone. Bar 20 (Gm) falls onto bar 1 (Dm).
const CHORD_OF_BAR = ["Dm", "Bb", "Dm", "Gm", "Bb", "Dm", "Gm", "Bb", "Dm", "Bb", "Gm", "Bb", "Dm", "Bb", "Gm", "Dm", "Bb", "Gm", "Bb", "Gm"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  Dm: { root: 2, tones: [2, 5, 9] }, Bb: { root: 10, tones: [10, 2, 5] }, Gm: { root: 7, tones: [7, 10, 2] },
};
const sections = [
  { id: "hook", fromBar: 0, toBar: 2, what: "wide: the glass lift rides down (rope stripes on 8ths); the 4 cables SNAP on 16ths, it falls; freeze, rewind" },
  { id: "slowmo", fromBar: 2, toBar: 6, what: "SLOW-MO x-ray, one step a bar: 1 the weights swing out, 2 the jaw grabs the red rope, 3 the rope pulls the lever and wedges up, 4 the wedges squeeze the rails, sparks, stop" },
  { id: "recap", fromBar: 6, toBar: 8, what: "wide x-ray: the chain lights up top to bottom, 1-2-3-4 on quarters, then 8ths, then 16ths; rewind" },
  { id: "build", fromBar: 8, toBar: 12, what: "real speed: the car rides back up to the top floor; it waits there while strands ping off the cables (snare roll); the kick drops out; SNAP" },
  { id: "drop", fromBar: 12, toBar: 16, what: "the fall, the governor trips (CLACK), the lever yanks, the wedges bite with sparks, stop; IT HELD! letter by letter; the wedges cool" },
  { id: "turn", fromBar: 16, toBar: 20, what: "rewind: the car rises back to the top floor a stripe a beat, the cables rejoin one a beat, and it rides down into the first frame" },
];

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number; durationBeats: number; tone?: number };
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  events.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}
const lead = (beat: number, entity: string, action: string, tone: number, vel = 0.9, len = 0.4) => ev(beat, entity, action, "lead", len, vel, { tone });
const stab = (beat: number, entity: string, action: string, up = 0, vel = 1, len = 0.9) => ev(beat, entity, action, "chord", len, vel, { tone: up });
const caught = (beat: number, entity: string, action: string, vel = 1) => { ev(beat, entity, action, "clack", 0.22, vel); ev(beat, entity, action, "clap", 0.3, vel); };

// ---------------------------------------------------------------- the car's path: keyframes (beat, y), linear between
const carKeys: [number, number][] = [];
/** the rope runs with the car: one stripe per crossing; each crossing is a lead note */
function ride(y0: number, dir: -1 | 1, beats: number[], tones: number[], entity = "rope", vel = 0.9) {
  beats.forEach((b, k) => {
    carKeys.push([b, r3(y0 + dir * STRIPE * k)]);
    if (tones[k] !== undefined) lead(b, entity, "stripe", tones[k], k % 2 === 0 ? vel : vel - 0.12);
  });
  return y0 + dir * STRIPE * (beats.length - 1);
}
const s8 = (b0: number, n: number) => Array.from({ length: n }, (_, k) => b0 + 0.5 * k);
const s16 = (b0: number, n: number) => Array.from({ length: n }, (_, k) => b0 + 0.25 * k);

// hook: bar 1 the ride down from the top floor on 8ths (CALL), the snap, the fall on 16ths, freeze
let y = ride(30, -1, [...s8(0, 10), ...s16(5, 8)], [2, 3, 4, 3, 2, 3, 5, 4, 3, 2, /* fall */ 2, 3, 4, 3, 4, 5, 4, 5]);
const Y_SNAP = 30 - STRIPE * 9; // 19.2: where it was when the cables went
carKeys.push([7, r3(y)]);
// rewind (4 steps on 16ths, lead falling) back to the snap
[0, 1, 2, 3].forEach((k) => { carKeys.push([7 + 0.25 * k + 0.01, r3(y + ((Y_SNAP - y) * (k + 1)) / 4)]); lead(7 + 0.25 * k, "tape", "rewind", [6, 4, 2, 0][k], 0.8, 0.2); });
// slow-mo: the same fall, slowly; the stripes speed up until the jaw grabs the rope at beat 14
const SLOW = [8, 9, 10, 11, 11.5, 12, 12.5, 13, 13.5, 14];
y = ride(Y_SNAP, -1, SLOW, [0, 1, 2, 3, 4, 5, 5, 4, 2, 1], "rope", 0.9);
// step 3: the rope is held, the car sinks on: the lever ticks up 8 times (8ths), one lead note a tick
const LEVER_TICKS = s8(16, 8);
LEVER_TICKS.forEach((b, k) => { carKeys.push([b, r3(y - 0.15 * (k + 1))]); lead(b, "lever", "tick", [1, 2, 3, 2, 3, 4, 3, 4][k], k % 2 ? 0.75 : 0.9); });
y -= 1.2;
// step 4: the wedges jam (20), the car slides on in sparks (16ths), stops (23)
const SPARKS_SLOW = s16(21, 8);
SPARKS_SLOW.forEach((b, k) => { carKeys.push([b, r3(y - 0.15 * (k + 1))]); lead(b, "sparks", "burst", [5, 4, 5, 3, 4, 2, 3, 1][k], 0.8, 0.2); });
y -= 1.2; // 6.0
carKeys.push([31, r3(y)]);
// recap rewind (31-32) to the build start, then the build: up to the top floor on 8ths (bars 9-10)
const Y_BUILD = 30 - STRIPE * 15; // 12
[0, 1, 2, 3].forEach((k) => carKeys.push([31 + 0.25 * k + 0.01, r3(y + ((Y_BUILD - y) * (k + 1)) / 4)]));
y = ride(Y_BUILD, 1, s8(32, 16), [0, 1, 2, 1, 2, 3, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5]);
const Y_TOP = y; // 30: it stands at the top floor while the strands go (bars 11-12)
carKeys.push([48, r3(y)]);
// drop: the fall (stripes accelerating), the trip at 50 (the rope stops), the lever yanks (3 ticks), the bite at 52
y = ride(Y_TOP, -1, [48, 48.5, 49, 49.25, 49.5, 49.75, 50], [undefined as unknown as number, 2, 3, 4, 3, 4, 5]);
[50.5, 51, 51.5].forEach((b, k) => { carKeys.push([b, r3(y - 0.8 * (k + 1))]); lead(b, "lever", "tick", [6, 5, 6][k], 0.95); });
y -= 2.4;
carKeys.push([52, r3(y)]);
const SPARKS_DROP = s16(52.25, 11);
SPARKS_DROP.forEach((b, k) => { carKeys.push([b, r3(y - (2.4 * (k + 1)) / 11)]); lead(b, "sparks", "burst", [4, 5, 6, 5, 4, 5, 6, 7, 6, 5, 4][k], k % 4 === 3 ? 1 : 0.82, 0.2); });
y -= 2.4; // 18.0: held
const Y_HELD = r3(y);
carKeys.push([64, Y_HELD]);
// turn: the whole thing rewinds up to the top floor on quarters (lead falling), the car settles, the cables rejoin
y = ride(Y_HELD, 1, [64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74], [7, 6, 5, 6, 4, 5, 3, 4, 2, 3, 1]);
lead(74, "car", "home", 2, 0.8, 1.8);
carKeys.push([80, r3(y)]);
if (Math.abs(y - 30) > 1e-6) throw new Error(`car path does not close: ${y}`);
carKeys.sort((a, b) => a[0] - b[0]);
const carAt = (b: number) => {
  if (b <= carKeys[0][0]) return carKeys[0][1];
  for (let k = 1; k < carKeys.length; k++) {
    const [b1, y1] = carKeys[k], [b0, y0] = carKeys[k - 1];
    if (b <= b1) return b1 === b0 ? y1 : y0 + ((y1 - y0) * (b - b0)) / (b1 - b0);
  }
  return carKeys[carKeys.length - 1][1];
};

// ---------------------------------------------------------------- one-off events
// hook: the 4 cables snap on 16ths
const SNAPS = s16(4, 4);
SNAPS.forEach((b, k) => stab(b, `cable${k}`, "snap", k, 0.85 + 0.05 * k, 0.22));
// slow-mo catches
caught(12, "weights", "hit stop");
caught(14, "jaw", "shut", 0.9);
caught(20, "wedges", "jam");
stab(23, "car", "stop", 0, 0.9);
// recap: the chain lights up top to bottom: quarters, 8ths, 16ths
const HI: [number, number][] = [
  ...[0, 1, 2, 3].map((k) => [24 + k, k] as [number, number]),
  ...[0, 1, 2, 3].map((k) => [28 + 0.5 * k, k] as [number, number]),
  ...[0, 1, 2, 3].map((k) => [30 + 0.25 * k, k] as [number, number]),
];
HI.forEach(([b, k], n) => {
  lead(b, ["weights", "jaw", "lever", "wedges"][k], "light", [6, 4, 2, 0][k] + (n >= 8 ? 1 : 0), n < 4 ? 1 : 0.85, n < 4 ? 0.8 : 0.2);
  if (n < 4) stab(b, ["weights", "jaw", "lever", "wedges"][k], "light", k, 0.75, 0.6);
});
[0, 1, 2, 3].forEach((k) => lead(31 + 0.25 * k, "tape", "rewind", [5, 3, 1, 0][k], 0.8, 0.2));
// build: strands ping off the cables: beats in bar 11, 8ths in bar 12 to beat 3, 16ths to the snap
const STRANDS = [40, 41, 42, 43, 44, 44.5, 45, 45.5, 46, 46.25, 46.5, 46.75, 47, 47.25];
const STRAND_TONES = [3, 4, 5, 4, 5, 4, 6, 5, 6, 5, 6, 7, 6, 7];
STRANDS.forEach((b, k) => { lead(b, `strand${k % 4}`, "ping", STRAND_TONES[k], 0.7 + 0.02 * k, k < 5 ? 0.8 : 0.22); ev(b, `strand${k % 4}`, "ping", "roll", 0.1, 0.4 + 0.04 * k); });
const SNAP2 = 47.5;
stab(SNAP2, "cables", "snap", 0, 1, 0.45);
// drop
stab(48, "car", "fall");
caught(50, "governor", "trip");
stab(52, "wedges", "bite");
caught(52, "wedges", "bite");
caught(55, "car", "stop", 0.9);
const LETTERS = s8(56, 8); // I T _ H E L D !
stab(56, "title", "held", 0, 1, 1.6);
LETTERS.forEach((b, k) => lead(b, "title", "letter", [4, 5, 6, 5, 4, 5, 7, 6][k], k % 2 ? 0.8 : 1));
const COOL = s8(60, 8); // the wedges cool: a glow pulse an 8th, fading
COOL.forEach((b, k) => lead(b, "wedges", "cool", [6, 5, 4, 3, 4, 2, 3, 2][k], 0.95 - 0.03 * k));
stab(60, "wedges", "cool", 1, 0.8, 0.9);
// turn: the cables rejoin one a beat
const REJOIN = [76, 77, 78, 79];
REJOIN.forEach((b, k) => { stab(b, `cable${k}`, "rejoin", 3 - k, 0.8, 0.45); lead(b, `cable${k}`, "rejoin", [5, 4, 3, 2][k], 0.85); });

// ---------------------------------------------------------------- grid parts
const HALF = (b: number) => b >= 8 && b < 32;
for (let b = 0; b < BEATS; b++) {
  const bar = Math.floor(b / 4), beat = b % 4;
  const drop = bar >= 12 && bar < 16;
  if (!(HALF(b) && beat % 2) && !(b >= 46 && b < 48)) ev(b, "lamps", "pulse", "kick", 0.4, 1);
  if (drop && beat === 3) ev(b + 0.75, "lamps", "push", "kick", 0.24, 0.8);
  // bass: the governor's speed light (on the HUD meter): 16ths, half density in the slow-mo, rests when the car stands
  const still = (b >= 23 && b < 31) || (b >= 46 && b < 48) || (b >= 55 && b < 60) || b >= 74;
  for (let s = 0; s < 4; s++) {
    if ((HALF(b) || still) && s % 2) continue;
    const idx = [[0, 0, 3, 0], [0, 3, 1, 0], [0, 0, 3, 0], [2, 0, 1, 3]][beat][s];
    ev(b + 0.25 * s, "meter", "blink", "bass", 0.2, s === 0 ? 0.95 : 0.8, { tone: idx });
  }
  for (let e = 0; e < 2; e++) ev(b + 0.5 * e, "warning", "blink", "hats", 0.05, e === 1 ? 0.8 : drop ? 0.5 : 0.35);
}
for (let bar = 2; bar < 18; bar++) {
  const b0 = bar * 4;
  if (bar >= 12 && bar < 16) for (let beat = 0; beat < 4; beat++) ev(b0 + beat + 0.5, "windows", "flash", "mid", 0.3, 0.8);
  else ev(b0, "windows", "glow", "mid", 4, 0.35);
}

// ---------------------------------------------------------------- per-frame state
type V3 = [number, number, number];
type Cam = { a: string; b: string; t: number };
const CAM_KEYS: [number, string][] = [
  [0, "wide"], [3, "wide"], [4, "snapLow"], [4.75, "snapLow"], [5.5, "wide"], [8, "wide"], [8, "gov"], [14, "gov"], [16, "gear"],
  [24, "gear"], [25.5, "wide"], [32, "wide"], [44, "wide"], [46, "snapTop"], [47.75, "snapTop"], [48.5, "wide"], [52, "wide"],
  [52, "gearHi"], [55.5, "gearHi"], [56.5, "held"], [60, "held"], [60, "gearHi"], [64, "gearHi"], [64, "wide"], [80, "wide"],
];
function camAt(b: number): Cam {
  for (let k = 1; k < CAM_KEYS.length; k++) {
    const [b0, s0] = CAM_KEYS[k - 1], [b1, s1] = CAM_KEYS[k];
    if (b < b1 || (k === CAM_KEYS.length - 1)) return { a: s0, b: s1, t: b1 === b0 ? 1 : r3(ease((b - b0) / (b1 - b0))) };
  }
  return { a: "wide", b: "wide", t: 0 };
}
const pulseOf = (f: number, inst: string, tau: number, ent?: string) => {
  let v = 0;
  for (const e of events) if (e.instrument === inst && (!ent || e.entityId === ent) && e.frame <= f && f - e.frame < 4 * tau) v = Math.max(v, Math.exp(-(f - e.frame) / tau) * e.velocity);
  return r3(v);
};
const flashAt = (f: number, beats: number[], tau = 3) => {
  let v = 0;
  for (const b of beats) { const d = f - frameOf(b); if (d >= 0 && d < 4 * tau) v = Math.max(v, Math.exp(-d / tau)); }
  return r3(v);
};
const lerpKeys = (b: number, keys: [number, number][]) => {
  if (b <= keys[0][0]) return keys[0][1];
  for (let k = 1; k < keys.length; k++) if (b <= keys[k][0]) {
    const [b0, v0] = keys[k - 1], [b1, v1] = keys[k];
    return b1 === b0 ? v1 : v0 + ((v1 - v0) * (b - b0)) / (b1 - b0);
  }
  return keys[keys.length - 1][1];
};
const stepKeys = (b: number, keys: [number, number][]) => { let v = keys[0][1]; for (const [kb, kv] of keys) if (b >= kb) v = kv; return v; };

const METER: [number, number][] = [[0, 0.3], [4.5, 0.3], [5, 0.55], [6.75, 0.85], [7, 0.85], [8, 0.4], [11, 0.6], [12, 0.85], [14, 1], [16, 1],
  [20, 0.6], [23, 0], [31, 0], [32, 0.3], [40, 0.3], [40.5, 0], [48, 0], [50, 1], [52, 0.8], [55, 0], [64, 0], [64.5, 0.3], [74, 0.3], [74.5, 0],
  [79, 0], [80, 0.3]];
const WEIGHTS: [number, number][] = [[0, 0], [5, 0], [6.75, 0.5], [7, 0.5], [8, 0], [9, 0.1], [10, 0.2], [10.5, 0.3], [11, 0.45], [11.5, 0.6], [12, 1],
  [31, 1], [32, 0], [48, 0], [49, 0.3], [49.5, 0.6], [50, 1], [64, 1], [67, 0], [80, 0]];
const JAW: [number, number][] = [[0, 0], [13.75, 0], [14, 1], [30.75, 1], [31, 0], [49.9, 0], [50, 1], [63.75, 1], [64, 0], [80, 0]];
// lever (and wedges): steps on the ticks
const LEVER: [number, number][] = [[0, 0], ...LEVER_TICKS.map((b, k) => [b, (k + 1) / 8] as [number, number]), [31, 1], [31.25, 0.66], [31.5, 0.33], [31.75, 0],
  [50.5, 1 / 3], [51, 2 / 3], [51.5, 1], [64, 1], [64.5, 0.5], [65, 0]];
const SNAP_AT = [...SNAPS];
function cablesAt(b: number) {
  return [0, 1, 2, 3].map((k) => {
    if (b < 8) return r3(clamp01((b - SNAP_AT[k]) * 4)) * (b < 7 ? 1 : 1);
    if (b < 31) return 1;
    if (b < 32) return r3(1 - clamp01((b - 31 - 0.25 * k) * 4));
    if (b < SNAP2) return 0;
    if (b < REJOIN[k]) return r3(clamp01((b - SNAP2) * 4));
    return r3(1 - clamp01((b - REJOIN[k]) * 4));
  });
}
const SPARK_BEATS = [...SPARKS_SLOW, ...SPARKS_DROP];
const HI_BY = [0, 1, 2, 3].map((k) => HI.filter(([, kk]) => kk === k).map(([b]) => b));

type Frame = Record<string, unknown>;
const frames: Frame[] = [];
let travel = 0, prevY = carAt(0);
const jawAt = (b: number) => lerpKeys(b, JAW);
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const carY = carAt(b);
  const held = (b > 14 && b <= 31) || (b > 50 && b <= 64);
  if (f > 0 && !held) travel += prevY - carY; // the rope runs with the car unless the jaw holds it
  prevY = carY;
  const cables = cablesAt(b);
  const meter = lerpKeys(b, METER);
  // spark bursts: the latest one decides the seed
  const lastSpark = SPARK_BEATS.filter((sb) => frameOf(sb) <= f).length;
  const heldTitle = b >= 56 && b < 72;
  const lettersShown = heldTitle ? LETTERS.filter((lb) => frameOf(lb) <= f).length : 0;
  const tag = b >= 8 && b < 24 ? 1 + Math.floor((b - 8) / 4) : 0;
  const floorLit = FLOOR_Y.findIndex((fy) => Math.abs(fy - carY) < 0.7);
  frames.push({
    cam: camAt(b), carY: r3(carY), cables, travel: r3(travel), govAngle: r3((travel / STRIPE) * (Math.PI / 2)),
    weights: r3(lerpKeys(b, WEIGHTS)), jaw: r3(jawAt(b)), lever: r3(stepKeys(b, LEVER)),
    sparks: flashAt(f, SPARK_BEATS, 2.5), sparkSeed: lastSpark,
    heat: r3(flashAt(f, COOL, 3) * 0.9 + (b >= 52 && b < 60 ? 0.6 : b >= 20 && b < 24 ? 0.5 : 0)),
    hi: HI_BY.map((bs) => flashAt(f, bs, 4)),
    strand: (() => { const i = STRANDS.filter((sb) => frameOf(sb) <= f).length - 1; return i < 0 ? { i: 0, v: 0 } : { i: i % 4, v: flashAt(f, [STRANDS[i]], 2.5) }; })(),
    lamp: pulseOf(f, "kick", 4), revs: pulseOf(f, "bass", 1.5), warn: pulseOf(f, "hats", 1.5), windows: pulseOf(f, "mid", 6),
    floorLit, meter: r3(meter),
    xray: r3(b < 8 ? 0 : b < 8.5 ? (b - 8) * 2 : b < 31 ? 1 : b < 32 ? 32 - b : 0),
    rewind: (b >= 7 && b < 8) || (b >= 31 && b < 32) || (b >= 64 && b < 72) ? 1 : 0,
    slow: b >= 8 && b < 31, tag, recap: b >= 24 && b < 31,
    cablesN: cables.filter((c) => c >= 0.5).length,
    title: heldTitle ? "IT HELD!" : "WHAT STOPS IT?", letters: lettersShown, titleFlash: flashAt(f, heldTitle ? LETTERS : [], 3),
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
const t0 = frames[0].travel as number, tl = frames[TOTAL_FRAMES - 1].travel as number;
const lastStep = carAt((TOTAL_FRAMES - 1) / FPB) - carAt(TOTAL_FRAMES / FPB);
const turns = (tl + lastStep - t0) / STRIPE;
console.log(`rope travel over the loop: ${r3(turns)} stripes (must be a whole even number: the wheel's quarter turns line up)`);
if (Math.abs(turns - Math.round(turns)) > 1e-3 || Math.round(turns) % 2) throw new Error("rope phase does not close");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/elevator", { recursive: true });
writeFileSync("public/elevator/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 29,
  chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, frames, events,
}));
for (const s of sections) console.log(`${s.id.padEnd(6)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(16)} | ${s.what}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
console.log(`car: start ${carAt(0)}, snap ${Y_SNAP}, build ${Y_BUILD}, top ${Y_TOP}, held ${Y_HELD}; frame 0 vs last: ${carAt(0)} / ${r3(carAt((TOTAL_FRAMES - 1) / FPB))}`);
void ({} as V3);
