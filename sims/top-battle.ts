// Red vs Blue: Top Battle v2 (Beat Wars). Two wooden tops in a steel dish; Red wins. Plan: docs/plans/top-battle.md.
// The motion is the sketch the owner approved (2026-12-11), plus two bars that set up the next round for the loop:
// - bars 1-2: each top shows its strength on a target (Red's DASH smashes a block out; Blue's SHIELD stops a block);
// - bars 3-6: the fight on curving paths (the bowl pulls a top back to the centre), clashes from different angles,
//   wall ricochets; Red's DASH bounces off the shield (bar 5);
// - bars 7-10: the DASH breaks through; Blue skids into the wall, its rim taps the floor each beat, it tips over,
//   rolls a circle on its side and stops; Red keeps spinning upright and glows: RED WINS;
// - bars 11-12: Blue is lifted out, Red glides back to its start, block 1 drops in: the next round (loop).
// Staged, not simulated: every hit, path and meter step is authored here.
// Clock: 128.57 BPM, 14 frames a beat, 12 bars = 672 frames = 22.4 s. Writes public/top-battle/timeline.json.
import { mkdirSync, writeFileSync } from "node:fs";

const FPB = 14;
const BARS = 12;
const BEATS = BARS * 4;
const FRAMES = BEATS * FPB;
const ARENA_R = 15, DISH_DEPTH = 2.6, TABLE_Y = -0.9;
const TOP_R = 3.6, CONTACT = 3.3, BLOCK_H = 1.3;
const WALL_R = 11; // a top's centre when its body meets the dish wall
const LIE = 0.9; // tilt (rad) at which a top's rim touches the floor with its spike still down
const floorY = (r: number) => DISH_DEPTH * Math.min(1, (r / ARENA_R) ** 2);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { x = clamp01(x); return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type V = [number, number];
const polar = (deg: number, r = WALL_R): V => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];

// ---------------------------------------------------------------- waypoints (beat, position, what happens there)
type WP = { b: number; p: V; kind: "land" | "path" | "clash" | "wall" | "hit" | "dash" | "blocked" | "tap"; straight?: boolean };
const R: WP[] = [], B: WP[] = [];
type Ev = { beat: number; kind: string; x: number; z: number; y: number; side?: "R" | "B" | "both" };
const events: Ev[] = [];
/** both tops touching at centre c, n = angle (deg) of the Red -> Blue direction */
function clash(b: number, c: V, deg: number, kind: WP["kind"] = "clash", straightR = false) {
  const n: V = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  R.push({ b, p: [c[0] - n[0] * CONTACT, c[1] - n[1] * CONTACT], kind, straight: straightR });
  B.push({ b, p: [c[0] + n[0] * CONTACT, c[1] + n[1] * CONTACT], kind });
  events.push({ beat: b, kind, x: c[0], z: c[1], y: floorY(Math.hypot(...c)) + 4.4, side: "both" });
}
function wall(side: "R" | "B", b: number, deg: number) {
  const p = polar(deg);
  (side === "R" ? R : B).push({ b, p, kind: "wall" });
  const e = polar(deg, WALL_R + TOP_R);
  events.push({ beat: b, kind: "wall", x: e[0], z: e[1], y: floorY(WALL_R) + 4.0, side });
}
const path = (side: "R" | "B", b: number, p: V, straight = false) => (side === "R" ? R : B).push({ b, p, kind: "path", straight });

// bar 1: Red lands and smashes block 1 out of the dish
const BLOCK1: V = [4, -4];
R.push({ b: 0, p: [-7, 3], kind: "path" }); // already spinning at frame 0 (it glided here at the end of the last round)
path("R", 2, [-9.5, -6]);
const d1: V = [BLOCK1[0] + 9.5, BLOCK1[1] + 6]; const l1 = Math.hypot(...d1); const n1: V = [d1[0] / l1, d1[1] / l1];
R.push({ b: 3, p: [BLOCK1[0] - n1[0] * (TOP_R + BLOCK_H), BLOCK1[1] - n1[1] * (TOP_R + BLOCK_H)], kind: "dash", straight: true });
events.push({ beat: 3, kind: "dash", x: BLOCK1[0] - n1[0] * BLOCK_H, z: BLOCK1[1] - n1[1] * BLOCK_H, y: floorY(6) + 3, side: "R" });
path("R", 4, [-1, -2.5]);
path("R", 6, [-8.5, -3]);
// bar 2: Blue lands; block 2 slides down the bowl into it and bounces off its shield; Blue barely moves
const BLUE_HOME: V = [6, 4];
B.push({ b: 4, p: BLUE_HOME, kind: "land" });
events.push({ beat: 4, kind: "land", x: BLUE_HOME[0], z: BLUE_HOME[1], y: floorY(Math.hypot(...BLUE_HOME)), side: "B" });
path("B", 5.5, [6.4, 3.6]);
B.push({ b: 7, p: [6.1, 4.2], kind: "blocked" });
const BLOCK2_FROM: V = [-4, 12];
const d2: V = [6.1 - BLOCK2_FROM[0], 4.2 - BLOCK2_FROM[1]]; const l2 = Math.hypot(...d2); const n2: V = [d2[0] / l2, d2[1] / l2];
const BLOCK2_HIT: V = [6.1 - n2[0] * (TOP_R + 1.1 + BLOCK_H), 4.2 - n2[1] * (TOP_R + 1.1 + BLOCK_H)];
events.push({ beat: 7, kind: "blocked", x: 6.1 - n2[0] * (TOP_R + 1.1), z: 4.2 - n2[1] * (TOP_R + 1.1), y: floorY(7) + 4.4, side: "B" });

// bars 3-6: the fight
clash(8, [1, 1], 12);
wall("R", 9, 175);
wall("B", 10, -35);
clash(11, [-2, -3], -34);
wall("R", 12, 150);
wall("B", 13, -120);
clash(14, [-3, 2], -69);
wall("B", 15, -80);
path("R", 15, [-8, 2.5]); // rears back
clash(16, [1, -3], -23, "blocked", true); // DASH into the shield: Red is thrown back
wall("R", 17, 150);
clash(18, [-5, 2.5], -17); // Blue presses Red against the wall
path("B", 19, [2.5, -1]);
wall("R", 19, 168);
clash(20, [-5.5, 1], 6);
path("R", 21, [-6, -6]);
path("B", 21, [6, 3]);
clash(22, [0, -3], 34);
path("R", 23, [-8.6, -6]); // rears back
path("B", 23, [3, 1]);

// bars 7-10: the knockout
const KO = 24;
clash(KO, [0, -1], 20, "dash", true);
wall("B", 25, 18);
const TAPS = [26, 27, 28, 29], TAP_POS: V[] = [[9.3, 1.6], [8.8, 0.1], [9.2, -1.3], [8.6, -2.3]];
TAPS.forEach((b, i) => B.push({ b, p: TAP_POS[i], kind: "tap" }));
const FALL = 30, STOP = 32.5, LIFT = 41; // Blue is lifted out of the dish from LIFT
B.push({ b: FALL, p: [8.4, -3.1], kind: "path" });
path("R", 25, [-6.5, -3.5]);
path("R", 28, [-3, -1.2]);
path("R", 32, [-2, 1]);
path("R", 41, [-2, 1]);
path("R", BEATS, [-7, 3]); // back to its start for the next round
path("B", BEATS, [8.4, -3.1]);

// ---------------------------------------------------------------- position along the waypoints
/** quadratic Bezier between waypoints, its control point pulled toward the dish centre (the bowl's pull) */
function along(list: WP[], b: number): V {
  let i = 0;
  while (i + 1 < list.length && list[i + 1].b <= b) i++;
  const a = list[i], c = list[Math.min(i + 1, list.length - 1)];
  if (c === a || b <= a.b) return a.p;
  const t = (b - a.b) / (c.b - a.b);
  const mid: V = [(a.p[0] + c.p[0]) / 2, (a.p[1] + c.p[1]) / 2];
  const k = c.straight ? 0 : 0.35;
  const ctl: V = [mid[0] * (1 - k), mid[1] * (1 - k)];
  // a top leaving a hit is fastest just after it and slows as the bowl brakes it; a DASH accelerates into its hit
  const u = c.straight ? t * t : c.kind === "path" && a.kind === "path" ? ease(t) : 1 - (1 - t) ** 1.6;
  const q = 1 - u;
  return [q * q * a.p[0] + 2 * q * u * ctl[0] + u * u * c.p[0], q * q * a.p[1] + 2 * q * u * ctl[1] + u * u * c.p[1]];
}

// ---------------------------------------------------------------- spin meters
const steps: { b: number; R: number; B: number }[] = [];
let mr = 1, mb = 1;
for (const e of [...events].sort((x, y) => x.beat - y.beat)) {
  if (e.kind === "clash") { mr -= 0.04; mb -= 0.035; }
  if (e.kind === "wall") { if (e.side === "R") mr -= 0.02; else mb -= 0.02; }
  if (e.kind === "blocked" && e.side === "both") mr -= 0.14;
  if (e.kind === "dash" && e.side === "both") { mb -= 0.3; mr -= 0.03; }
  steps.push({ b: e.beat, R: mr, B: mb });
}
const meterAt = (side: "R" | "B", b: number) => {
  let v = 1;
  for (const s of steps) if (s.b <= b + 1e-9) v = s[side];
  if (side === "B" && b > 25) v = lerp(v, 0, clamp01((b - 25) / (FALL - 25)));
  if (b > 44) v = lerp(v, 1, ease((b - 44) / 3)); // both refilled for the next round
  return Math.max(0, v);
};

// ---------------------------------------------------------------- per frame
const state: { R: number[]; B: number[]; k: number[][]; m: number[]; cam: number[] }[] = [];
const spin = { R: 0, B: 0 };
const velLean = (list: WP[], b: number): V => {
  const p0 = along(list, b - 0.05), p1 = along(list, b + 0.05);
  return [(p1[0] - p0[0]) * 0.06, (p1[1] - p0[1]) * 0.06]; // a top leans a little into its motion
};
for (let f = 0; f < FRAMES; f++) {
  const b = f / FPB;
  // Red
  let [rx, rz] = along(R, b);
  let ry = floorY(Math.hypot(rx, rz));
  if (b < 0.01) ry += 0;
  const mR = meterAt("R", b);
  const [lx, lz] = velLean(R, b);
  const precR = (1 - mR) * 0.12;
  const rt: V = [lx + precR * Math.cos(b * 5), lz + precR * Math.sin(b * 5)];
  spin.R += 0.3 + 0.5 * mR;
  const flameR = (b > 2.4 && b <= 3.1) || (b > 15.5 && b <= 16.1) || (b > 23.4 && b <= 24.1) ? 1 : 0;
  const glowR = b >= STOP && b < LIFT ? 1 : 0;
  // Blue
  let bx: number, bz: number, by: number, bt: V, spinB = 0.3 + 0.5 * meterAt("B", b);
  if (b < 3.5) { [bx, bz] = BLUE_HOME; by = 60; bt = [0, 0]; }
  else if (b < 4) { [bx, bz] = BLUE_HOME; by = floorY(Math.hypot(...BLUE_HOME)) + 14 * (1 - ((b - 3.5) * 2) ** 2); bt = [0, 0]; }
  else if (b < 25.5) {
    [bx, bz] = along(B, b); by = floorY(Math.hypot(bx, bz));
    const mB = meterAt("B", b); const [vx, vz] = velLean(B, b); const prec = (1 - mB) * 0.12;
    bt = [vx + prec * Math.cos(b * 5 + 1), vz + prec * Math.sin(b * 5 + 1)];
  } else if (b < FALL) {
    // the death wobble: the lean grows, precessing once a beat; the rim taps the floor on each beat and bounces up less
    [bx, bz] = along(B, b); by = floorY(Math.hypot(bx, bz));
    const psi = 2 * Math.PI * (b - 25.5) * 1.0 + 0.6;
    const k = Math.floor(b), s = b - k;
    const dip = [0.45, 0.32, 0.2, 0.1][Math.max(0, Math.min(3, k - 26))];
    const mag = b < 26 ? lerp(0.15, LIE, ease((b - 25.5) * 2)) : LIE - dip * Math.sin(Math.PI * s) ** 0.8;
    bt = [mag * Math.cos(psi), mag * Math.sin(psi)];
    spinB = lerp(0.45, 0.15, (b - 25.5) / (FALL - 25.5));
  } else {
    // on its side: rolls a circle round its spike, slowing to a stop
    [bx, bz] = along(B, FALL); by = floorY(Math.hypot(bx, bz));
    const t = Math.min(b, STOP) - FALL, T = STOP - FALL;
    const psi = 2 * Math.PI * (FALL - 25.5) + 0.6 + 2 * Math.PI * 0.684 * (t - (t * t) / (2 * T)); // comes to rest leaning toward screen-left, side-on to the camera, so it reads as lying down
    bt = [LIE * Math.cos(psi), LIE * Math.sin(psi)];
    spinB = b < STOP ? 0.25 * (1 - t / T) : 0;
    if (b >= LIFT) { const u = clamp01((b - LIFT) / 2.5); by += 62 * u * u; bt = [bt[0] * (1 - ease(u * 2)), bt[1] * (1 - ease(u * 2))]; }
  }
  spin.B += spinB;
  const shieldB = (b >= 6.8 && b < 7.6) || (b >= 15.8 && b < 16.6) || (b >= 23.6 && b < 24) ? 1 : 0; // up for each hit it meets; the KO DASH shatters it
  // blocks [x, y, z, rotation, visible]
  const blk: number[][] = [];
  if (b < 3) blk.push([BLOCK1[0], floorY(Math.hypot(...BLOCK1)) + BLOCK_H, BLOCK1[1], 0, 1]);
  else if (b < 4.6) {
    const t = (b - 3) / 1.6; const to: V = [BLOCK1[0] + n1[0] * 22, BLOCK1[1] + n1[1] * 22];
    blk.push([lerp(BLOCK1[0], to[0], t), lerp(floorY(Math.hypot(...BLOCK1)) + BLOCK_H, TABLE_Y + BLOCK_H, t) + 10 * 4 * t * (1 - t), lerp(BLOCK1[1], to[1], t), t * 9, 1]);
  } else if (b >= 45) { const t = clamp01(b - 45); blk.push([BLOCK1[0], floorY(Math.hypot(...BLOCK1)) + BLOCK_H + 30 * (1 - t * t), BLOCK1[1], 0, 1]); }
  else blk.push([0, -50, 0, 0, 0]);
  if (b < 4.25) blk.push([0, -50, 0, 0, 0]);
  else if (b < 5.5) { const t = clamp01((b - 4.25) / 0.75); blk.push([BLOCK2_FROM[0], floorY(ARENA_R) + 1.2 + BLOCK_H + 30 * (1 - t * t), BLOCK2_FROM[1], 0.3, 1]); }
  else if (b < 7) {
    const t = ((b - 5.5) / 1.5) ** 1.5; const x = lerp(BLOCK2_FROM[0], BLOCK2_HIT[0], t), z = lerp(BLOCK2_FROM[1], BLOCK2_HIT[1], t);
    blk.push([x, floorY(Math.hypot(x, z)) + BLOCK_H, z, 0.3 + t, 1]);
  } else if (b < 8.6) {
    const t = (b - 7) / 1.6; const to: V = [BLOCK2_HIT[0] - n2[0] * 20, BLOCK2_HIT[1] - n2[1] * 20];
    blk.push([lerp(BLOCK2_HIT[0], to[0], t), lerp(floorY(Math.hypot(...BLOCK2_HIT)) + BLOCK_H, TABLE_Y + BLOCK_H, t) + 8 * 4 * t * (1 - t), lerp(BLOCK2_HIT[1], to[1], t), 1.3 + t * 7, 1]);
  } else blk.push([0, -50, 0, 0, 0]);
  // camera [dist, tilt, tx, ty, yaw, tz]: on Red in bar 1, on Blue in bar 2, then the whole dish
  const shots = [[44, 0.5, -2, 3, 0.32, -1], [44, 0.5, 5, 3, 0.32, 3], [54, 0.52, 0, 3, 0.32, 0], [60, 0.55, 3, 2.5, 0.32, 0]];
  const w1 = ease((b - 3.3) / 0.7), w2 = ease((b - 7.5) / 1), w3 = ease((b - 24.5) / 2);
  const cam = shots[0].map((v, j) => lerp(lerp(lerp(v, shots[1][j], w1), shots[2][j], w2), shots[3][j], w3));
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  state.push({
    R: [rx, ry, rz, rt[0], rt[1], spin.R, flameR, 0, glowR].map(r3),
    B: [bx, by, bz, bt[0], bt[1], spin.B, 0, shieldB, 0].map(r3),
    k: blk.map((x) => x.map(r3)), m: [meterAt("R", b), meterAt("B", b)].map(r3), cam: cam.map(r3),
  });
}
// from bar 3 the camera follows the fight: it aims at the smoothed midpoint of the two tops and pulls back as they
// spread apart, so both stay in frame (a sports camera, not a fixed tripod)
{
  const mid = state.map((s) => [(s.R[0] + s.B[0]) / 2, (s.R[2] + s.B[2]) / 2, Math.hypot(s.R[0] - s.B[0], s.R[2] - s.B[2])]);
  const W = 16;
  for (let f = 0; f < FRAMES; f++) {
    const b = f / FPB;
    if (b < 7.5) continue;
    let x = 0, z = 0, d = 0, n = 0;
    for (let k = Math.max(4 * FPB, f - W); k <= Math.min(FRAMES - 1, f + W); k++) { x += mid[k][0]; z += mid[k][1]; d += mid[k][2]; n++; }
    x /= n; z /= n; d /= n;
    const track = [46 + d * 1.6, 0.55, x * 0.8, 2.5, 0.32, z * 0.8];
    const w = ease((b - 7.5) / 1);
    state[f].cam = state[f].cam.map((v, j) => Math.round(lerp(v, track[j], w) * 1000) / 1000);
  }
}
// bars 11-12: the camera glides back to the opening shot on Red (frame 0)
for (let f = 0; f < FRAMES; f++) {
  const w = ease((f / FPB - 42) / 5.5);
  if (w > 0) state[f].cam = state[f].cam.map((v, j) => Math.round(lerp(v, [44, 0.5, -2, 3, 0.32, -1][j], w) * 1000) / 1000);
}
// Red's spin: make the total a whole number of stripe periods (pi/2) so the loop seam does not jump
{
  const total = state[FRAMES - 1].R[5], k = (Math.round(total / (Math.PI / 2)) * (Math.PI / 2)) / total;
  state.forEach((s) => (s.R[5] = Math.round(s.R[5] * k * 1000) / 1000));
}
events.push({ beat: 5, kind: "land", x: BLOCK2_FROM[0], z: BLOCK2_FROM[1], y: floorY(ARENA_R) + 1.2, side: "K" as "R" });
events.push({ beat: 46, kind: "land", x: BLOCK1[0], z: BLOCK1[1], y: floorY(Math.hypot(...BLOCK1)), side: "K" as "R" });
// tap events (the rim hitting the floor), the fall
TAPS.forEach((b) => { const s = state[b * FPB].B; events.push({ beat: b, kind: "tap", x: s[0] + s[3] * 4, z: s[2] + s[4] * 4, y: s[1] + 0.4, side: "B" }); });
events.push({ beat: FALL, kind: "tap", x: state[FALL * FPB].B[0], z: state[FALL * FPB].B[2], y: state[FALL * FPB].B[1] + 0.4, side: "B" });
events.sort((a, b) => a.beat - b.beat);

// checks: no overlap while both spin upright, real contact on each clash, nobody through the wall
for (let f = 4 * FPB; f < KO * FPB + FPB; f++) {
  const d = Math.hypot(state[f].R[0] - state[f].B[0], state[f].R[2] - state[f].B[2]);
  if (d < 2 * CONTACT - 0.4) throw new Error(`overlap at beat ${(f / FPB).toFixed(2)}: ${d.toFixed(2)}`);
}
for (let f = 0; f < FRAMES; f++) for (const s of ["R", "B"] as const) if (state[f][s][1] < 50 && Math.hypot(state[f][s][0], state[f][s][2]) > WALL_R + 0.3) throw new Error(`${s} through the wall at beat ${(f / FPB).toFixed(2)}`);
const speed = (s: "R" | "B") => Math.max(...state.slice(1).map((x, i) => Math.hypot(x[s][0] - state[i][s][0], x[s][2] - state[i][s][2])));

const r3 = (v: number) => Math.round(v * 1000) / 1000;

// ================================================================ the music, built from the same events
// One key (C Aeolian), a chord per bar; every note below is a picture: see docs/plans/top-battle.md (v2).
const BPM = (60 * 30) / FPB;
const CHORDS: Record<string, number[]> = { Cm: [0, 3, 7], Ab: [8, 0, 3], Fm: [5, 8, 0], Gm: [7, 10, 2] };
const CHORD_OF_BAR = ["Cm", "Fm", "Cm", "Ab", "Fm", "Gm", "Cm", "Ab", "Cm", "Ab", "Fm", "Gm"];
const sections = [
  { id: "intro", fromBar: 0, toBar: 2, what: "Red smashes a block (ATTACK); Blue's shield stops one (DEFENSE)" },
  { id: "fight", fromBar: 2, toBar: 6, what: "curving paths, clashes from new angles, wall ricochets; Red's DASH bounces off the shield (bar 5)" },
  { id: "knockout", fromBar: 6, toBar: 8, what: "DASH breaks the shield; Blue skids to the wall, its rim taps the floor each beat, it falls" },
  { id: "win", fromBar: 8, toBar: 10, what: "Blue rolls to a stop; Red spins alone, glowing: RED WINS" },
  { id: "reset", fromBar: 10, toBar: 12, what: "Blue is lifted out, Red glides back, a block drops in: the next round" },
];
const sectionOf = (bar: number) => sections.find((s) => s.fromBar <= bar && bar < s.toBar)!.id;
const chordAt = (beat: number) => CHORD_OF_BAR[Math.floor(beat / 4)];
const chordEnd = (beat: number) => { let bar = Math.floor(beat / 4); const c = CHORD_OF_BAR[bar]; while (bar < BARS && CHORD_OF_BAR[bar] === c) bar++; return bar * 4; };
const place = (pc: number, floor: number) => floor + ((((pc - floor) % 12) + 12) % 12);
const ladder = (chord: string, lo: number, hi: number) => { const o: number[] = []; for (let p = lo; p <= hi; p++) if (CHORDS[chord].includes(p % 12)) o.push(p); return o; };
type Side = "R" | "B";
const LADDER: Record<Side, [number, number]> = { R: [60, 79], B: [72, 91] };
const P = (s?: string) => (s && s.trim() ? s.trim().split(/\s+/).map((x) => x.split(":").map(Number) as [number, number]) : []);
// the hook (beat in bar : ladder step). Red calls, Blue answers; who leads follows the fight
const HOOK: { R?: string; B?: string; name: string }[] = [
  { R: "0:0 .75:2 1.5:1 2:2 2.75:3 3.5:1", name: "A (Red alone)" },
  { B: "0:2 .75:3 1.5:1 2:2 2.75:4 3.5:2", name: "A answer (Blue alone)" },
  { R: "0:0 .75:2 1.5:1", B: "2:2 2.75:3 3.5:1", name: "A" },
  { R: "0:0 .75:2 1.5:3 1.75:2", B: "2:3 2.75:4 3.5:2", name: "A'" },
  { R: "0:2 .75:1 1.5:0", B: "2:1 2.75:2 3.5:4", name: "B (shield holds)" },
  { R: "0:2 .75:3 1.5:4 1.75:3", B: "2:2 2.5:1 3:0", name: "B'" },
  { R: "0:4 .25:3 .5:2 .75:1 1:2 1.5:3", B: "2:1 2.75:0 3.5:1", name: "C (Red's run)" },
  { B: "0.5:2 1.5:1", R: "2:3 2.75:2 3.5:1", name: "C' (Blue fading)" },
  { R: "0:3 .75:4 1.5:5 2:4 2.75:2 3.5:0", name: "W (Red wins)" },
  { R: "0:3 .75:4 1.5:4 1.75:3 2:2 2.75:1 3.5:0", name: "W'" },
  { R: "0:2 .75:3 1.5:4 2:3 2.75:1 3.5:0", name: "W''" },
  { R: "0:4 .5:3 .75:2 1:1 1.5:2 2:3 2.75:2", name: "turn" },
];
if (HOOK.length !== BARS || CHORD_OF_BAR.length !== BARS) throw new Error("hook/chords");
type HNote = { beat: number; step: number; pitch: number; side: Side };
const hook: HNote[] = [];
for (let bar = 0; bar < BARS; bar++) for (const side of ["R", "B"] as const) {
  const lad = ladder(CHORD_OF_BAR[bar], ...LADDER[side]);
  for (const [b, step] of P(HOOK[bar][side])) {
    if (step >= lad.length) throw new Error(`step ${step} bar ${bar + 1} ${side}`);
    hook.push({ beat: bar * 4 + b, step, pitch: lad[step], side });
  }
}
hook.sort((a, b) => a.beat - b.beat);
for (const n of hook) if (n.side === "B" && (n.beat < 4 || n.beat >= FALL)) throw new Error(`Blue plays at ${n.beat} while not spinning upright`);

type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; pitch?: number;
  velocity: number; durationBeats: number; section: string; chord: string; side?: string; lamp?: number; x?: number; z?: number };
const music: MusicEvent[] = [];
const counters: Record<string, number> = {};
const frameOf = (beat: number) => Math.floor(beat * FPB + 1e-6);
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  if (Math.abs(beat * 4 - Math.round(beat * 4)) > 1e-9) throw new Error(`off the 16th grid ${entityId} ${beat}`);
  music.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats,
    section: sectionOf(Math.floor(beat / 4)), chord: chordAt(beat), ...extra });
}
// kick: the 16 rim lamps flash together on every beat
for (let b = 0; b < BEATS; b++) ev(b, "lamps", "flash", "kick", 0.4, b % 4 === 0 ? 1 : 0.95);
// bass: the two floor rings pulse in turn on the off-beats (more of them as the fight heats up)
let ring = 0;
for (let bar = 0; bar < BARS; bar++) {
  const s = sectionOf(bar);
  const offs = s === "knockout" ? [0.25, 0.5, 0.75] : s === "fight" || s === "win" ? [0.5, 0.75] : [0.5];
  const root = place(CHORDS[CHORD_OF_BAR[bar]][0], 33);
  for (let beat = 0; beat < 4; beat++) for (const o of offs) {
    const pickup = beat === 3 && o === 0.75 && CHORD_OF_BAR[(bar + 1) % BARS] !== CHORD_OF_BAR[bar];
    ev(bar * 4 + beat + o, "rings", "pulse", "bass", 0.2, o === 0.5 ? 0.95 : 0.8, { pitch: root + (pickup ? 12 : 0), lamp: ring++ % 2 });
  }
}
// the hook: the top that plays flashes its waist band (and a ring of sparks at its spike)
for (const n of hook) {
  const mine = hook.filter((q) => q.side === n.side);
  const k = mine.indexOf(n);
  const nxt = k + 1 < mine.length ? mine[k + 1].beat : BEATS;
  const dur = Math.min(Math.max(0.15, Math.min(0.45, (nxt - n.beat) * 0.85)), chordEnd(n.beat) - n.beat - 0.02);
  ev(n.beat, n.side === "R" ? "red" : "blue", "band", n.side === "R" ? "red" : "blue", dur, n.beat % 1 === 0 ? 0.95 : 0.85, { pitch: n.pitch, side: n.side });
  // bars 9-12: a second voice a chord tone under Red's hook (the band flashes brighter)
  if (n.side === "R" && n.beat >= 32 && n.step > 0) {
    const lad = ladder(chordAt(n.beat), ...LADDER.R);
    ev(n.beat, "red", "band", "red2", dur, 0.8, { pitch: lad[n.step - 1], side: "R" });
  }
}
// the hits
for (const h of events) {
  const chord = chordAt(h.beat), ch = CHORDS[chord];
  const at = { x: r3(h.x), z: r3(h.z) };
  if (h.kind === "clash") {
    ev(h.beat, "tops", "clash", "clap", 0.3, 0.95, at);
    ev(h.beat, "tops", "clash", "spark", 0.3, 0.9, { ...at, pitch: place(ch[1], 52) });
    ev(h.beat, "tops", "clash", "spark", 0.3, 0.9, { ...at, pitch: place(ch[2], 52) });
  } else if (h.kind === "wall") ev(h.beat, h.side === "R" ? "red" : "blue", "wall", "hats", 0.1, 0.95, at);
  else if (h.kind === "dash") {
    ev(h.beat, "red", h.side === "both" ? "dash-breaks-shield" : "dash-smashes-block", "dash", 0.5, 1, { ...at, pitch: place(ch[0], 48) });
    ev(h.beat, "red", "dash", "clap", 0.3, 1, at);
    if (h.side === "both") ev(h.beat, "blue", "shield-shatters", "gate", 0.25, 0.95, at);
  } else if (h.kind === "blocked") {
    if (h.side === "both") ev(h.beat, "red", "dash-blocked", "dash", 0.5, 1, { ...at, pitch: place(ch[0], 48) });
    ev(h.beat, "blue", "shield-blocks", "gate", 0.25, 0.95, at);
  } else if (h.kind === "tap") ev(h.beat, "blue", "rim-tap", "roll", 0.15, 0.6 + 0.08 * (h.beat - 26), at);
}
// Red's victory glow: a held root in octaves while the ring around its waist is lit
for (const [b, d] of [[STOP, 36 - STOP], [36, 4], [40, LIFT - 40]] as const) ev(b, "red", "glow", "glow", d - 0.02, 0.9, { pitch: place(CHORDS[chordAt(b)][0], 48) });

// validate: every pitch in its chord and cut at the chord change; the metal hat (tuned to C) only on chords with a C
music.sort((a, b) => a.beat - b.beat || a.id.localeCompare(b.id));
for (const e of music) {
  if (e.beat < 0 || e.beat >= BEATS) throw new Error(`bounds ${e.id}`);
  if (e.pitch !== undefined && !CHORDS[e.chord].includes(e.pitch % 12)) throw new Error(`${e.id} pitch ${e.pitch} not in ${e.chord}`);
  if (e.pitch !== undefined && e.beat + e.durationBeats > chordEnd(e.beat) + 1e-9) throw new Error(`${e.id} rings into the next chord`);
  if (e.instrument === "hats" && !CHORDS[e.chord].includes(0)) throw new Error(`${e.id}: the C hat on ${e.chord}`);
}
const redAt = new Set(music.filter((e) => e.instrument === "red").map((e) => e.beat));
const both = music.filter((e) => e.instrument === "blue" && redAt.has(e.beat));
if (both.length) throw new Error(`red and blue together at ${both.map((e) => e.beat)}`);

mkdirSync("public/top-battle", { recursive: true });
writeFileSync("public/top-battle/timeline.json", JSON.stringify({
  version: 2, fps: 30, bpm: BPM, framesPerBeat: FPB, beatsPerBar: 4, bars: BARS, totalFrames: FRAMES, winner: "R",
  ko: KO, fall: FALL, stop: STOP, lift: LIFT, chords: CHORDS, chordOfBar: CHORD_OF_BAR, hookOfBar: HOOK.map((h) => h.name), sections,
  state, hits: events.map((e) => ({ ...e, frame: frameOf(e.beat) })), events: music,
}));
for (const s of sections) console.log(`${s.id.padEnd(9)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(12)} hook ${HOOK.slice(s.fromBar, s.toBar).map((h) => h.name).join(" | ")}`);
const count = (i: string) => music.filter((e) => e.instrument === i).length;
console.log(`top-battle: ${FRAMES} frames, ${events.length} hits; max speed R ${speed("R").toFixed(2)} B ${speed("B").toFixed(2)}; events ` +
  ["kick", "bass", "red", "red2", "blue", "clap", "spark", "hats", "dash", "gate", "roll", "glow"].map((i) => `${i} ${count(i)}`).join(", "));
console.log("hits per beat:", [...Array(BEATS).keys()].map((b) => events.filter((e) => e.beat === b).map((e) => e.kind[0] + (e.side ?? "")[0]).join("+") || "-").join(" "));
