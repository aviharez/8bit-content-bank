// Red vs Blue: Claw Duel. A twin claw machine, first to 3 prizes. Plan: docs/plans/claw-duel.md.
//
// Clock: 150 BPM at 30 fps = 12 frames a beat, a 16th = 3 frames. 24 bars = 96 beats = 1152 frames = 38.4 s.
// Beat is the time authority; every event lands on an exact frame. Staged mechanics (entertainment rules): the claws
// move on the 16th grid, every grab, slip and landing is scheduled here, and the music is composed from these events.
//
// Each bar one claw is the STEPPER (walks over the pile on 8ths, stops, descends) and the other the DROPPER (lands on
// beat 1, grabs, lifts, carries back to the chute on beat 4, lets go). Gantry position = note: idx 0 is over the chute,
// idx 5 by the divider.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 150;
export const FPB = 12;
export const BARS = 24;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1152
const frameOf = (beat: number) => Math.round(beat * FPB);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

// C# Aeolian; every chord holds C#, the swoop kick's note.
const CHORD_OF_BAR = ["C#m", "C#m", "A", "A", "F#m", "F#m", "A", "A", "C#m", "C#m", "F#m", "F#m",
  "A", "A", "F#m", "F#m", "C#m", "C#m", "F#m", "A", "C#m", "C#m", "A", "A"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  "C#m": { root: 1, tones: [1, 4, 8] }, A: { root: 9, tones: [9, 1, 4] }, "F#m": { root: 6, tones: [6, 9, 1] },
};
const sections = [
  { id: "hook", fromBar: 0, toBar: 4, what: "red slips on frame 0; blue scores; red scores (1-1); blue slips" },
  { id: "trade", fromBar: 4, toBar: 8, what: "red hits the lip; blue scores (1-2); red slips; blue whiffs. Hats add 16ths" },
  { id: "build", fromBar: 8, toBar: 12, what: "red scores (2-2); match point: blue slips, red whiffs, blue hits the lip. Bass on every off-beat" },
  { id: "tension", fromBar: 12, toBar: 16, what: "both go for gold and slip; bar 15 both lift together; bar 16 held breath: blue's capsule hits the lip, red lets go" },
  { id: "drop", fromBar: 16, toBar: 20, what: "RED WINS 3-2; jackpot, one more prize every bar; blue dark" },
  { id: "turn", fromBar: 20, toBar: 24, what: "x4; lamps out, prizes rain back, 0-0; blue wakes; red steps onto the yellow bear (frame 0)" },
];

// ---------------------------------------------------------------- geometry (shared with scene.ts)
type Side = "red" | "blue";
const SX: Record<Side, number> = { red: -1, blue: 1 };
const RAIL_Y = 40.6, CLAW_S = 1.55, BASE_TOP = 14;
const HOME_U = 5.65, HOME_Z = 6.35;
const uOf = (idx: number) => HOME_U - 2.6 * idx; // gantry position (outwards from the half's centre) for a note idx
const HANG_UP = 3, HANG_DOWN = 13.4;
const clawY = (hang: number) => RAIL_Y - 1.2 - hang - 0.9 * CLAW_S;
const worldX = (side: Side, u: number) => SX[side] * (10.5 + u);

// ---------------------------------------------------------------- the prizes
type Prize = { id: string; side: Side; kind: "bear" | "capsule"; color: string; scale: number; idx: number; z: number; ry: number };
const PRIZES: Prize[] = [
  { id: "yellow", side: "red", kind: "bear", color: "fee761", scale: 0.95, idx: 3, z: -3, ry: 0.4 },
  { id: "pink", side: "red", kind: "bear", color: "f6757a", scale: 0.95, idx: 4, z: 1, ry: -0.3 },
  { id: "cyan", side: "red", kind: "capsule", color: "2ce8f5", scale: 1, idx: 2, z: -5, ry: 0 },
  { id: "green", side: "red", kind: "bear", color: "63c74d", scale: 0.95, idx: 5, z: -2, ry: 0.6 },
  { id: "gold", side: "red", kind: "bear", color: "feae34", scale: 1.1, idx: 4, z: -6, ry: 0.2 },
  { id: "orange", side: "red", kind: "capsule", color: "f77622", scale: 1, idx: 1, z: -6, ry: 0 },
  { id: "white", side: "red", kind: "bear", color: "ffffff", scale: 0.95, idx: 3, z: 2, ry: -0.5 },
  { id: "b-green", side: "blue", kind: "capsule", color: "63c74d", scale: 1, idx: 3, z: -2, ry: 0 },
  { id: "b-purple", side: "blue", kind: "capsule", color: "b55088", scale: 1, idx: 4, z: -4, ry: 0 },
  { id: "b-orange", side: "blue", kind: "bear", color: "f77622", scale: 0.95, idx: 5, z: 0, ry: -0.4 },
  { id: "b-white", side: "blue", kind: "capsule", color: "ffffff", scale: 1, idx: 1, z: -4, ry: 0 },
  { id: "b-gold", side: "blue", kind: "capsule", color: "feae34", scale: 1.1, idx: 4, z: 1, ry: 0 },
];
const P = Object.fromEntries(PRIZES.map((p) => [p.id, p]));
const restY = (p: Prize) => (p.kind === "bear" ? 17.2 : 18.6);
const heldOff = (p: Prize) => (p.kind === "bear" ? 7.4 : 6.0) * (p.scale > 1 ? 1.05 : 1);
const homeOf = (p: Prize): number[] => [worldX(p.side, uOf(p.idx)), restY(p), p.z];

// ---------------------------------------------------------------- events
type Ev = {
  id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number;
  durationBeats: number; idx?: number; team?: Side;
};
const events: Ev[] = [];
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<Ev> = {}) {
  events.push({ id: `${instrument}-${events.length}`, beat: r3(beat), frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}

// claw motion: per channel, keys "arrive at frame f with value v, moving over the d frames before"
type Key = { f: number; v: number; d: number; mode?: "in" | "smooth" };
type Ch = "u" | "z" | "hang" | "open";
const keys: Record<Side, Record<Ch, Key[]>> = {
  red: { u: [], z: [], hang: [], open: [] }, blue: { u: [], z: [], hang: [], open: [] },
};
// where each claw is at frame 0 (and therefore at the last frame): red landed on the yellow bear, blue parked
const START: Record<Side, Record<Ch, number>> = {
  red: { u: uOf(3), z: -3, hang: HANG_DOWN, open: 1 }, blue: { u: HOME_U, z: HOME_Z, hang: HANG_UP, open: 0 },
};
const cur: Record<Side, Record<Ch, number>> = { red: { ...START.red }, blue: { ...START.blue } };
function key(side: Side, ch: Ch, beat: number, v: number, d: number, mode: Key["mode"] = "smooth") {
  keys[side][ch].push({ f: frameOf(beat), v, d, mode });
  cur[side][ch] = v;
}
function moveTo(side: Side, beat: number, u: number, z: number, d: number) {
  key(side, "u", beat, u, d);
  key(side, "z", beat, z, d);
}

// prize states: [frame from, state]
type PState = { kind: "home" } | { kind: "held"; side: Side } | { kind: "fall"; to: number[]; land: number; arc: number; then: "home" | "sink" } | { kind: "gone" } | { kind: "rain" };
const pstates: Record<string, [number, PState][]> = Object.fromEntries(PRIZES.map((p) => [p.id, [[0, { kind: "home" }]]]));
const pset = (id: string, beat: number, s: PState) => pstates[id].push([frameOf(beat), s]);
const CHUTE_IN = (side: Side) => [SX[side] * 16.15, BASE_TOP + 1.2, HOME_Z];
const LIP = (side: Side) => [SX[side] * 15.2, BASE_TOP + 7.2, 2.8];

const scores: Record<Side, number[]> = { red: [], blue: [] }; // beats a prize lands in the chute
const jackpot: number[] = [];
const voice = (s: Side) => (s === "red" ? "lead" : "blue");

/** The stepper: 8th steps from where it is (call), a stop over the target on the "and" of 3, then down onto it. */
function step(side: Side, bar: number, steps: number[], stop: number, targetZ: number, descend = true) {
  const b0 = bar * 4, z0 = cur[side].z;
  key(side, "open", b0 + 0.25, 0, 4);
  steps.forEach((idx, k) => {
    const z = z0 + ((targetZ - z0) * (k + 1)) / 6;
    moveTo(side, b0 + k * 0.5, uOf(idx), z, 3);
    ev(b0 + k * 0.5, `${side}-claw`, "step", voice(side), 0.5, 0.8, { idx, team: side });
  });
  moveTo(side, b0 + 2.5, uOf(stop), targetZ, 3);
  ev(b0 + 2.5, `${side}-claw`, "stop", voice(side), descend ? 0.5 : 1.0, 1.0, { idx: stop, team: side });
  if (descend) {
    key(side, "open", b0 + 2.5, 1, 3);
    key(side, "hang", b0 + 4, HANG_DOWN, 12, "in"); // lands on the next downbeat (the kick)
  }
}
/** A walk with no drop (the turn): out and back home. */
function walk(side: Side, bar: number, steps: number[], zOut: number) {
  const b0 = bar * 4;
  key(side, "open", b0 + 0.25, 0, 4);
  steps.forEach((idx, k) => {
    moveTo(side, b0 + k * 0.5, uOf(idx), HOME_Z + (zOut - HOME_Z) * Math.sin((Math.PI * (k + 1)) / 6), 3);
    ev(b0 + k * 0.5, `${side}-claw`, "step", voice(side), 0.5, 0.8, { idx, team: side });
  });
  moveTo(side, b0 + 2.5, HOME_U, HOME_Z, 3);
  ev(b0 + 2.5, `${side}-claw`, "stop", voice(side), 1.0, 1.0, { idx: 0, team: side });
}
/** 16th moves back to the chute on beat 4 (the answer). */
function carry(side: Side, beat: number, from: number, fromZ: number, idxs: number[], vel: number) {
  idxs.forEach((idx, k) => {
    moveTo(side, beat + k * 0.25, k === idxs.length - 1 ? HOME_U : uOf(idx), fromZ + ((HOME_Z - fromZ) * (k + 1)) / idxs.length, 2);
    ev(beat + k * 0.25, `${side}-claw`, "carry", voice(side), 0.25, vel, { idx, team: side });
  });
  void from;
}
const carryIdx = (t: number) => [Math.ceil((2 * t) / 3), Math.ceil(t / 3), 0];

type Outcome = "score" | "slip" | "lip" | "whiff";
/** The dropper: landed on beat 1, grab, lift on 16ths, carry back on beat 4, let go on its last 16th. */
function drop(side: Side, bar: number, prize: string | null, outcome: Outcome, target: { idx: number; z: number }, reaim = false) {
  const b0 = bar * 4;
  const p = prize ? P[prize] : null;
  ev(b0, `${side}-claw`, "land", "kick", 0.25, 1);
  key(side, "open", b0 + 0.75, outcome === "whiff" ? 0 : 0.22, 2);
  ev(b0 + 0.75, `${side}-claw`, outcome === "whiff" ? "whiff" : "grab", "grab", 0.25, outcome === "whiff" ? 0.6 : 1.0, { team: side });
  if (p) pset(p.id, b0 + 0.75, { kind: "held", side });
  for (let k = 0; k < 4; k++) {
    key(side, "hang", b0 + 1 + k * 0.25, HANG_DOWN - ((HANG_DOWN - HANG_UP) * (k + 1)) / 4, 2);
    ev(b0 + 1 + k * 0.25, `${side}-winch`, "lift", "bass", 0.25, 0.75 + 0.05 * k, { team: side, idx: k >= 2 ? 1 : 0 });
  }
  if (outcome === "slip" && p) {
    pset(p.id, b0 + 1.5, { kind: "fall", to: homeOf(p), land: frameOf(b0 + 2), arc: 0, then: "home" });
    [4, 2, 0].forEach((idx, k) => ev(b0 + 1.5 + k * 0.25, p.id, "slip", "grab", 0.25, k === 2 ? 1.0 : 0.85 - 0.12 * k, { idx, team: side }));
    key(side, "open", b0 + 1.5, 0.35, 2);
  }
  if (reaim) {
    // no carry home: it shuffles back over the prize on 16ths (the answer), opens, and drops again on the next downbeat
    [Math.min(5, target.idx + 1), Math.max(0, target.idx - 1), target.idx].forEach((idx, k) => {
      moveTo(side, b0 + 3 + k * 0.25, uOf(idx), target.z, 2);
      ev(b0 + 3 + k * 0.25, `${side}-claw`, "aim", voice(side), 0.25, 0.9, { idx, team: side });
    });
    key(side, "open", b0 + 3.5, 1, 2);
    key(side, "hang", b0 + 4, HANG_DOWN, 12, "in");
    return;
  }
  const empty = outcome === "slip" || outcome === "whiff";
  carry(side, b0 + 3, target.idx, target.z, carryIdx(target.idx), empty ? 0.6 : 0.95);
  key(side, "open", b0 + 3.75, 1, 2);
  ev(b0 + 3.75, `${side}-claw`, "release", "grab", 0.25, empty ? 0.45 : 0.8, { idx: 1, team: side });
  if (p && outcome === "score") {
    pset(p.id, b0 + 3.75, { kind: "fall", to: CHUTE_IN(side), land: frameOf(b0 + 4), arc: 0, then: "sink" });
    ev(b0 + 4, `${side}-chute`, "score", "clap", 0.25, 1, { team: side });
    scores[side].push(b0 + 4);
  }
  if (p && outcome === "lip") {
    // released a little short: it hits the striped lip on the downbeat and bounces back onto the pile
    pset(p.id, b0 + 3.75, { kind: "fall", to: LIP(side), land: frameOf(b0 + 4), arc: 0, then: "home" });
    pset(p.id, b0 + 4, { kind: "fall", to: homeOf(p), land: frameOf(b0 + 4.5), arc: 4, then: "home" });
    ev(b0 + 4, `${side}-chute`, "lip", "clunk", 0.25, 1, { team: side });
    ev(b0 + 4.5, p.id, "bounce", "clunk", 0.25, 0.6, { team: side });
  }
}

// ---------------------------------------------------------------- the match (bar numbers are 0-based here)
const tgt = (id: string) => ({ idx: P[id].idx, z: P[id].z });
const WHIFF_R = { idx: 2, z: -1 }, WHIFF_B = { idx: 2, z: -3 };
// bars 1-4: hook
drop("red", 0, "yellow", "slip", tgt("yellow")); step("blue", 0, [0, 2, 1, 2, 4], 3, P["b-green"].z);
step("red", 1, [0, 2, 1, 2, 3], 4, P.pink.z); drop("blue", 1, "b-green", "score", tgt("b-green"));
drop("red", 2, "pink", "score", tgt("pink")); step("blue", 2, [1, 3, 5, 4, 5], 4, P["b-purple"].z);
step("red", 3, [4, 3, 2, 3, 1], 2, P.cyan.z); drop("blue", 3, "b-purple", "slip", tgt("b-purple"));
// bars 5-8: trade
drop("red", 4, "cyan", "lip", tgt("cyan")); step("blue", 4, [0, 2, 1, 3, 5], 4, P["b-purple"].z);
step("red", 5, [0, 2, 1, 3, 4], 5, P.green.z); drop("blue", 5, "b-purple", "score", tgt("b-purple"));
drop("red", 6, "green", "slip", tgt("green")); step("blue", 6, [3, 4, 3, 2, 1], 2, WHIFF_B.z);
step("red", 7, [0, 1, 2, 3, 1], 2, P.cyan.z); drop("blue", 7, null, "whiff", WHIFF_B);
// bars 9-12: build
drop("red", 8, "cyan", "score", tgt("cyan")); step("blue", 8, [0, 2, 4, 3, 4], 5, P["b-orange"].z);
step("red", 9, [5, 3, 4, 2, 3], 2, WHIFF_R.z); drop("blue", 9, "b-orange", "slip", tgt("b-orange"));
drop("red", 10, null, "whiff", WHIFF_R); step("blue", 10, [2, 3, 2, 1, 0], 1, P["b-white"].z);
step("red", 11, [0, 2, 3, 5, 3], 4, P.gold.z); drop("blue", 11, "b-white", "lip", tgt("b-white"));
// bars 13-14: both go for gold
drop("red", 12, "gold", "slip", tgt("gold")); step("blue", 12, [0, 1, 3, 2, 5], 4, P["b-gold"].z);
step("red", 13, [1, 2, 3, 4, 5], 4, P.gold.z); drop("blue", 13, "b-gold", "slip", tgt("b-gold"), true);

// bar 15: the race. Both land on their gold prize together; the lift rises on alternating 16ths (red calls on the
// 8ths, blue answers on the "e" and "a"), then both carry it back, red on the 8ths, blue on the 16ths between
const LIP_U = HOME_U - 1.6; // blue stops a little short: over the striped lip, not the chute
{
  const b0 = 14 * 4;
  ev(b0, "both-claws", "land", "kick", 0.25, 1);
  key("red", "open", b0 + 0.75, 0.22, 2); key("blue", "open", b0 + 0.75, 0.22, 2);
  ev(b0 + 0.75, "red-claw", "grab", "grab", 0.25, 1.0, { team: "red" });
  ev(b0 + 0.75, "blue-claw", "grab", "grab", 0.25, 0.9, { team: "blue" });
  pset("gold", b0 + 0.75, { kind: "held", side: "red" });
  pset("b-gold", b0 + 0.75, { kind: "held", side: "blue" });
  const RED_UP = [0, 2, 3, 5], BLUE_UP = [1, 2, 4, 3];
  for (let k = 0; k < 4; k++) {
    const h = HANG_DOWN - ((HANG_DOWN - HANG_UP) * (k + 1)) / 4;
    key("red", "hang", b0 + 1 + k * 0.5, h, 2);
    ev(b0 + 1 + k * 0.5, "red-claw", "lift", "lead", 0.25, 0.75 + 0.05 * k, { idx: RED_UP[k], team: "red" });
    ev(b0 + 1 + k * 0.5, "red-winch", "lift", "bass", 0.25, 0.8, { team: "red", idx: k >= 2 ? 1 : 0 });
    key("blue", "hang", b0 + 1.25 + k * 0.5, h, 2);
    ev(b0 + 1.25 + k * 0.5, "blue-claw", "lift", "blue", 0.25, 0.75 + 0.05 * k, { idx: BLUE_UP[k], team: "blue" });
    ev(b0 + 1.25 + k * 0.5, "blue-winch", "lift", "bass", 0.25, 0.75, { team: "blue", idx: k >= 2 ? 1 : 0 });
  }
  const zr = P.gold.z, zb = P["b-gold"].z;
  moveTo("red", b0 + 3, uOf(2), zr + (HOME_Z - zr) / 2, 2); ev(b0 + 3, "red-claw", "carry", "lead", 0.25, 1.0, { idx: 2, team: "red" });
  moveTo("blue", b0 + 3.25, uOf(2), zb + (HOME_Z - zb) / 2, 2); ev(b0 + 3.25, "blue-claw", "carry", "blue", 0.25, 0.95, { idx: 2, team: "blue" });
  moveTo("red", b0 + 3.5, HOME_U, HOME_Z, 2); ev(b0 + 3.5, "red-claw", "carry", "lead", 0.25, 1.0, { idx: 0, team: "red" });
  moveTo("blue", b0 + 3.75, LIP_U, HOME_Z, 2); ev(b0 + 3.75, "blue-claw", "carry", "blue", 0.25, 0.95, { idx: 1, team: "blue" });
}
// bar 16: held breath. No kick, no bass: both hang over the front and tremble (snare roll). Blue's capsule slips
// out early, hits the lip and bounces back onto the pile; red's prongs creep open and let go on the last 16th
const BLUE_SLIP = 61.5;
{
  const b0 = 15 * 4;
  ev(b0, "red-claw", "hang", "lead", 2.9, 0.9, { idx: 3, team: "red" });
  ev(b0 + 0.5, "blue-claw", "hang", "blue", 1.0, 0.8, { idx: 2, team: "blue" });
  for (let k = 0; k < 12; k++) ev(b0 + k * 0.25, "claws", "tremble", "roll", 0.25, 0.35 + 0.05 * k);
  // blue: the capsule slides out of the prongs (three falling notes), CLUNK on the lip, bounces home
  key("blue", "open", BLUE_SLIP, 0.4, 2);
  pset("b-gold", BLUE_SLIP, { kind: "fall", to: LIP("blue"), land: frameOf(BLUE_SLIP + 0.5), arc: 0, then: "home" });
  [4, 2, 0].forEach((idx, k) => ev(BLUE_SLIP + k * 0.25, "b-gold", "slip", "grab", 0.25, k === 2 ? 1.0 : 0.85 - 0.12 * k, { idx, team: "blue" }));
  pset("b-gold", BLUE_SLIP + 0.5, { kind: "fall", to: homeOf(P["b-gold"]), land: frameOf(BLUE_SLIP + 1), arc: 4, then: "home" });
  ev(BLUE_SLIP + 0.5, "blue-chute", "lip", "clunk", 0.25, 1, { team: "blue" });
  ev(BLUE_SLIP + 1, "b-gold", "bounce", "clunk", 0.25, 0.6, { team: "blue" });
  key("blue", "open", b0 + 3.25, 1, 4);
  // red: the prongs creep open on 16ths, then let go
  [2, 1, 0].forEach((idx, k) => {
    key("red", "open", b0 + 3 + k * 0.25, 0.22 + 0.16 * (k + 1), 2);
    ev(b0 + 3 + k * 0.25, "red-claw", "creep", "lead", 0.25, 0.85 + 0.05 * k, { idx, team: "red" });
  });
  key("red", "open", b0 + 3.75, 1, 2);
  ev(b0 + 3.75, "red-claw", "release", "grab", 0.25, 1.0, { idx: 1, team: "red" });
  pset("gold", b0 + 3.75, { kind: "fall", to: CHUTE_IN("red"), land: frameOf(b0 + 4), arc: 0, then: "sink" });
  ev(b0 + 4, "red-chute", "score", "clap", 0.25, 1, { team: "red" });
  ev(b0 + 4, "red-marquee", "win", "chord", 0.75, 1);
  scores.red.push(b0 + 4);
  // blue, beaten, drifts back home slowly over the first two beats of the drop (no note: incidental motion)
  key("blue", "u", b0 + 6, HOME_U, 24);
}
// bars 17-20: jackpot. Each bar: 16th steps to a prize (call), stop, drop on beat 3, grab, lift, carry, let go
const JACK: [string, number[], number][] = [["green", [0, 1, 2, 3, 4], 5], ["orange", [2, 1, 2, 3, 2], 1], ["white", [0, 2, 1, 2, 4], 3], ["yellow", [0, 2, 3, 5, 4], 3]];
JACK.forEach(([id, steps, stop], k) => {
  const b0 = (16 + k) * 4, p = P[id];
  key("red", "open", b0 + 0.25, 0, 2);
  steps.forEach((idx, s) => {
    moveTo("red", b0 + 0.25 + s * 0.25, uOf(idx), HOME_Z + ((p.z - HOME_Z) * (s + 1)) / 6, 2);
    ev(b0 + 0.25 + s * 0.25, "red-claw", "step", "lead", 0.25, 0.85, { idx, team: "red" });
  });
  moveTo("red", b0 + 1.5, uOf(stop), p.z, 2);
  key("red", "open", b0 + 1.5, 1, 2);
  ev(b0 + 1.5, "red-claw", "stop", "lead", 0.5, 1.0, { idx: stop, team: "red" });
  key("red", "hang", b0 + 2, HANG_DOWN, 6, "in");
  key("red", "open", b0 + 2.25, 0.22, 2);
  ev(b0 + 2.25, "red-claw", "grab", "grab", 0.25, 1.0, { team: "red" });
  pset(id, b0 + 2.25, { kind: "held", side: "red" });
  key("red", "hang", b0 + 2.5, (HANG_DOWN + HANG_UP) / 2, 2);
  key("red", "hang", b0 + 2.75, HANG_UP, 2);
  carry("red", b0 + 3, stop, p.z, carryIdx(stop), 0.95);
  key("red", "open", b0 + 3.75, 1, 2);
  ev(b0 + 3.75, "red-claw", "release", "grab", 0.25, 0.8, { idx: 1, team: "red" });
  pset(id, b0 + 3.75, { kind: "fall", to: CHUTE_IN("red"), land: frameOf(b0 + 4), arc: 0, then: "sink" });
  ev(b0 + 4, "red-chute", "jackpot", "clap", 0.25, 1, { team: "red" });
  ev(b0 + 4, "red-marquee", "jackpot", "chord", 0.75, 1);
  jackpot.push(b0 + 4);
});
// bar 21: x4 lands; red's victory lap (call), blue wakes up (answer)
walk("red", 20, [1, 2, 3, 2, 1], -2);
carry("blue", 83, 2, HOME_Z, [1, 2, 0], 0.9);
// bar 22: the lamps go out on 8ths (red), the prizes rain back onto the piles on 16ths, blue's lamps go out (answer)
const LAMP_OUT: [Side, number, number][] = [["red", 84, 2], ["red", 84.5, 1], ["red", 85, 0], ["blue", 87.5, 1], ["blue", 87.75, 0]];
for (const [side, beat, idx] of LAMP_OUT) ev(beat, `${side}-lamps`, "lamp-out", voice(side), side === "red" ? 0.45 : 0.22, 0.9, { idx, team: side });
const gone = PRIZES.filter((p) => pstates[p.id].some(([, s]) => s.kind === "fall" && s.then === "sink"));
gone.forEach((p, k) => {
  const beat = 85.25 + k * 0.25;
  pset(p.id, beat - 0.5, { kind: "rain" });
  pset(p.id, beat, { kind: "home" });
  ev(beat, p.id, "rain", "hats", 0.1, 0.9, { team: p.side });
});
// bar 23: blue's lap (call), red answers; bar 24: red steps onto the yellow bear (frame 0), blue answers
walk("blue", 22, [1, 3, 2, 3, 1], -3);
carry("red", 91, 2, HOME_Z, [2, 1, 0], 0.9);
step("red", 23, [0, 1, 2, 1, 2], 3, P.yellow.z);
carry("blue", 95, 2, HOME_Z, [2, 1, 0], 0.9);

// ---------------------------------------------------------------- the rhythm section, each tied to a visible thing
for (let b = 0; b < BEATS; b++) {
  const bar = Math.floor(b / 4);
  if (bar === 15) continue; // held breath
  if (!events.some((e) => e.instrument === "kick" && e.beat === b)) ev(b, "gantry", "chunk", "kick", 0.25, 1);
}
// bass: the claws bob up on their cables on the off-beats (on every off-beat from bar 9), rolling 16ths in the drop
const winch = new Set(events.filter((e) => e.instrument === "bass").map((e) => e.beat));
for (let bar = 0; bar < BARS; bar++) {
  const b0 = bar * 4;
  if (bar === 14 || bar === 15) continue;
  if (bar >= 16 && bar < 20) {
    for (let beat = 0; beat < 4; beat++) for (const s of [0.25, 0.5, 0.75]) {
      if (!winch.has(b0 + beat + s)) ev(b0 + beat + s, "red-winch", "roll", "bass", 0.25, s === 0.5 ? 0.95 : 0.8, { idx: s === 0.5 ? 1 : 0, team: "red" });
    }
    continue;
  }
  const offs = bar >= 8 && bar < 14 ? [0.5, 1.5, 2.5, 3.5] : [0.5, 2.5, 3.5];
  for (const o of offs) if (!winch.has(b0 + o)) ev(b0 + o, "cables", "bob", "bass", 0.25, 0.9, { idx: 0 });
}
// hats: the chaser lights on the control ledge step on the off-beat 8ths; quiet 16ths from bar 5 and in the drop
for (let b = 0; b < BEATS; b++) {
  const bar = Math.floor(b / 4);
  if (bar === 15 || bar === 21) continue;
  ev(b + 0.5, "chaser", "step", "hats", 0.1, 0.85);
  if ((bar >= 4 && bar < 15) || (bar >= 16 && bar < 20)) for (const s of [0.25, 0.75]) ev(b + s, "chaser", "tick", "hats", 0.1, 0.4);
}
// mids: the glass boxes glow with the chord (held a bar); from bar 9 and in the drop the marquees flash on the off-beats
for (let bar = 0; bar < BARS; bar++) {
  const b0 = bar * 4;
  if ((bar >= 8 && bar < 12) || (bar >= 16 && bar < 20)) for (let k = 0; k < 4; k++) ev(b0 + k + 0.5, "marquee", "flash", "mid", 0.3, 0.8);
  else ev(b0, "glass", "glow", "mid", 3.98, bar === 15 ? 0.5 : 0.35);
}

// ---------------------------------------------------------------- per-frame state (the scene draws only this)
function chan(side: Side, ch: Ch, f: number) {
  let v = START[side][ch];
  for (const k of keys[side][ch]) {
    if (f >= k.f) { v = k.v; continue; }
    if (f > k.f - k.d) {
      const t = (f - (k.f - k.d)) / k.d;
      return v + (k.v - v) * (k.mode === "in" ? t * t : ease(t));
    }
    break;
  }
  return v;
}
for (const s of ["red", "blue"] as Side[]) for (const ch of ["u", "z", "hang", "open"] as Ch[]) {
  keys[s][ch].sort((a, b) => a.f - b.f);
  const last = keys[s][ch].filter((k) => k.f <= TOTAL_FRAMES).pop();
  const endV = last ? last.v : START[s][ch];
  if (Math.abs(endV - START[s][ch]) > 1e-6) throw new Error(`${s} ${ch} ends at ${endV}, starts at ${START[s][ch]}: no loop`);
}
const pulse = (f: number, at: number, fall = 2.5) => { const k = f - at; return k < -1 ? 0 : k <= 0 ? 1 + k : Math.exp(-k / fall); };
const of = (inst: string) => events.filter((e) => e.instrument === inst);
const kicks = of("kick").map((e) => e.frame), bobs = of("bass").filter((e) => e.action === "bob").map((e) => e.frame);
const chaserFr = of("hats").filter((e) => e.entityId === "chaser" && e.action === "step").map((e) => e.frame);
const noteFr: Record<Side, number[]> = {
  red: events.filter((e) => e.team === "red" && (e.instrument === "lead")).map((e) => e.frame),
  blue: events.filter((e) => e.team === "blue" && e.instrument === "blue").map((e) => e.frame),
};
const rolls = of("roll").map((e) => e.frame);
const mids = of("mid");
const clapsOf = (s: Side) => of("clap").filter((e) => e.team === s).map((e) => e.frame);
const lampOut: Record<Side, number[]> = { red: [], blue: [] };
for (const e of events) if (e.action === "lamp-out") lampOut[e.team as Side].push(e.frame);
const chords = of("chord").map((e) => e.frame);

/** Camera keys: frame, [distance, tilt, target x, target y, yaw]. Open wide, zoom in on both, back out for the loop. */
const WIDE = [172, 0.28, 0, 35, 0.2], CLOSE = [152, 0.32, -2.5, 21.5, 0.16];
const camKeys: [number, number[]][] = [[0, WIDE], [24, WIDE], [96, CLOSE], [1008, CLOSE], [1104, WIDE], [TOTAL_FRAMES, WIDE]];
function camAt(f: number) {
  for (let k = 0; k < camKeys.length - 1; k++) {
    const [f0, a] = camKeys[k], [f1, b] = camKeys[k + 1];
    if (f >= f0 && f <= f1) { const t = f1 === f0 ? 1 : ease((f - f0) / (f1 - f0)); return a.map((v, i) => r3(v + (b[i] - v) * t)); }
  }
  return WIDE;
}

type ClawF = { u: number; z: number; hang: number; open: number; lamp: number; dim: number };
type Frame = {
  claws: Record<Side, ClawF>; prizes: number[][]; score: Record<Side, number>; lampFlash: Record<Side, number>;
  flap: Record<Side, number>; kick: number; chaser: number; glow: number; chord: string; flood: number; sub: string; cam: number[];
};
const frames: Frame[] = [];
// prize positions are integrated forward (the sim may carry state; the renderer may not)
const ppos: Record<string, number[]> = Object.fromEntries(PRIZES.map((p) => [p.id, [...homeOf(p), p.ry, 1]]));
const fallFrom: Record<string, { f: number; pos: number[] }> = {};
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const beat = f / FPB, bar = Math.floor(beat / 4);
  const kick = Math.max(0, ...kicks.map((k) => (Math.abs(f - k) < 12 ? pulse(f, k) : 0)));
  const bob = Math.max(0, ...bobs.map((k) => (Math.abs(f - k) < 12 ? pulse(f, k, 2) : 0)));
  const claws = {} as Record<Side, ClawF>;
  for (const s of ["red", "blue"] as Side[]) {
    let u = chan(s, "u", f);
    const ri = rolls.findIndex((r) => f >= r && f < r + 3);
    if (ri >= 0 && (s === "red" || f < frameOf(BLUE_SLIP))) u += 0.22 * (ri % 2 ? 1 : -1) * (s === "red" ? 1 : -1);
    const lamp = Math.max(0.25, ...noteFr[s].map((k) => (Math.abs(f - k) < 10 ? pulse(f, k, 3) : 0)));
    // blue's half goes dark when red wins (bar 17), and wakes when blue answers in bar 21
    const dim = s === "red" ? 1 : beat < 64 ? 1 : beat < 83 ? 1 - 0.7 * clamp01((beat - 64) / 2) : 0.3 + 0.7 * clamp01((beat - 83) / 1);
    claws[s] = { u: r3(u), z: r3(chan(s, "z", f)), hang: r3(chan(s, "hang", f) + 0.5 * kick - 0.45 * bob), open: r3(chan(s, "open", f)), lamp: r3(lamp), dim: r3(dim) };
  }
  const prizes = PRIZES.map((p) => {
    let st: PState = { kind: "home" }, sf = 0;
    for (const [pf, s] of pstates[p.id]) if (pf <= f) { st = s; sf = pf; }
    const pos = ppos[p.id];
    if (st.kind === "home") { const h = homeOf(p); pos.splice(0, 5, h[0], h[1], h[2], p.ry, 1); }
    else if (st.kind === "held") {
      const c = claws[st.side];
      pos.splice(0, 5, worldX(st.side, c.u), clawY(c.hang) - heldOff(p), c.z, p.ry + 0.08 * Math.sin(f * 0.7), 1);
    } else if (st.kind === "fall") {
      if (!fallFrom[p.id] || fallFrom[p.id].f !== sf) fallFrom[p.id] = { f: sf, pos: f === sf ? [...pos] : [...pos] };
      const from = fallFrom[p.id].pos, t = clamp01((f - sf) / Math.max(1, st.land - sf));
      if (f <= st.land) {
        const y = from[1] + (st.to[1] - from[1]) * (st.arc ? t : t * t) + st.arc * 4 * t * (1 - t);
        pos.splice(0, 5, from[0] + (st.to[0] - from[0]) * t, y, from[2] + (st.to[2] - from[2]) * t, p.ry + 2.5 * t, 1);
      } else if (st.then === "sink") {
        const k = f - st.land; // in the chute: sinks through the hole into the prize door
        pos.splice(0, 5, st.to[0], st.to[1] - 1.4 * k, st.to[2], p.ry, k < 6 ? 1 : 0);
      } else { const h = homeOf(p); pos.splice(0, 5, h[0], h[1], h[2], p.ry, 1); }
    } else if (st.kind === "gone") pos[4] = 0;
    else if (st.kind === "rain") {
      const t = clamp01((f - sf) / 6), h = homeOf(p);
      pos.splice(0, 5, h[0], 39 - (39 - h[1]) * t * t, h[2], p.ry + 3 * (1 - t), 1);
    }
    return pos.map(r3);
  });
  const score = {} as Record<Side, number>, lampFlash = {} as Record<Side, number>, flap = {} as Record<Side, number>;
  for (const s of ["red", "blue"] as Side[]) {
    const cs = clapsOf(s).filter((c) => !jackpot.map(frameOf).includes(c));
    score[s] = Math.max(0, Math.min(3, cs.filter((c) => c <= f).length) - lampOut[s].filter((c) => c <= f).length);
    lampFlash[s] = r3(Math.max(0, ...clapsOf(s).map((c) => (f >= c && f - c < 16 ? Math.exp(-(f - c) / 4) : 0))));
    flap[s] = r3(Math.max(0, ...clapsOf(s).map((c) => (f >= c - 1 && f - c < 10 ? pulse(f, c, 3) : 0))));
  }
  const chaser = chaserFr.filter((c) => c <= f).length;
  let glow = 0.4;
  for (const m of mids) {
    if (m.action === "glow" && f >= m.frame && f < m.frame + m.durationBeats * FPB) glow = 0.45 + 0.25 * Math.exp(-(f - m.frame) / 20);
    if (m.action === "flash" && Math.abs(f - m.frame) < 8) glow = Math.max(glow, 0.4 + 0.6 * pulse(f, m.frame, 2.5));
  }
  const flood = Math.max(0, ...chords.map((c) => (f >= c && f - c < 20 ? Math.exp(-(f - c) / 6) : 0)));
  const jp = jackpot.filter((j) => frameOf(j) <= f).length;
  const sub = beat >= 84 ? "FIRST TO 3 PRIZES" : jp > 0 ? `JACKPOT x${jp}` : beat >= 64 ? "RED WINS!" : score.red === 2 && score.blue === 2 ? "NEXT PRIZE WINS" : "FIRST TO 3 PRIZES";
  frames.push({ claws, prizes, score, lampFlash, flap, kick: r3(kick), chaser, glow: r3(glow), chord: CHORD_OF_BAR[bar], flood: r3(flood), sub, cam: camAt(f) });
}

// ---------------------------------------------------------------- checks
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat) && Number.isInteger(e.beat * 4))) throw new Error("event off the 16th grid or out of range");
const leadAt = (inst: string) => new Set(events.filter((e) => e.instrument === inst).map((e) => e.beat));
const both = [...leadAt("lead")].filter((b) => leadAt("blue").has(b));
if (both.length) throw new Error(`red and blue on the same 16th: ${both}`);
const final = frames[TOTAL_FRAMES - 1];
if (final.score.red !== 0 || final.score.blue !== 0) throw new Error("scores do not reset for the loop");
const wins = scores.red.length, bwins = scores.blue.length;
if (wins !== 3 || bwins !== 2) throw new Error(`score ${wins}-${bwins}, expected 3-2`);
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
const outEvents = events;

mkdirSync("public/claw-duel", { recursive: true });
writeFileSync("public/claw-duel/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 11,
  chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, prizes: PRIZES, frames, events: outEvents,
}));

for (const s of sections) console.log(`${s.id.padEnd(8)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(22)} | ${s.what}`);
const count = (i: string) => outEvents.filter((e) => e.instrument === i).length;
console.log(`events ${outEvents.length}: ` + ["kick", "lead", "blue", "grab", "bass", "hats", "mid", "clap", "chord", "clunk", "roll"].map((i) => `${i} ${count(i)}`).join(", "));
console.log(`scores red at bars ${scores.red.map((b) => b / 4 + 1).join(" ")}, blue at bars ${scores.blue.map((b) => b / 4 + 1).join(" ")}; jackpots at bars ${jackpot.map((b) => b / 4 + 1).join(" ")}`);
