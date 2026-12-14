// It's Stuck! A vending machine's coin checker refuses fake coins; two real coins free a stuck bag (and yours).
// Plan: docs/plans/vending-machine.md.
//
// Clock: 150 BPM (1800/12) at 30 fps = 12 frames a beat; a 16th is exactly 3 frames. 20 bars = 80 beats = 960 frames
// = 32 s. Beat is the time authority; frame = round(beat x 12). Staged mechanics (entertainment rules): every coin
// contact (slot, rail, gap, magnet, cradle, cup) is a keyframe on the 16th grid; the coin moves between keyframes.
//
// The checker (top to bottom): rail 1 with a SIZE gap (a small coin drops through), rail 2 past a MAGNET (steel sticks
// and is wiped off), the WEIGHT cradle (a real coin tips it to CASH; a light token slides off to RETURN). Rejects fall
// down the red slide to the return cup (CLUNK).
import { mkdirSync, writeFileSync } from "node:fs";
import {
  B4, BIN_Y, COIN_R, COL_X, CUP, DEEP_Z, MECH, MECH_Z, ROW_Y, SLOT, SPIRAL_PITCH, railPoint, slotZ,
} from "../src/videos/vending-machine/geom";

export const FPS = 30;
export const BPM = 150;
export const FPB = 12;
export const BARS = 20;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 960
const frameOf = (beat: number) => Math.round(beat * FPB);

// G Aeolian. G is in every chord, so the held swoop kick on G2 is always a chord tone. Bar 20 (Cm) falls onto bar 1 (Gm).
const CHORD_OF_BAR = ["Gm", "Eb", "Gm", "Cm", "Gm", "Eb", "Gm", "Eb", "Cm", "Eb", "Cm", "Eb", "Gm", "Cm", "Gm", "Eb", "Cm", "Gm", "Eb", "Cm"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  Gm: { root: 7, tones: [7, 10, 2] }, Eb: { root: 3, tones: [3, 7, 10] }, Cm: { root: 0, tones: [0, 3, 7] },
};
const sections = [
  { id: "hook", fromBar: 0, toBar: 2, what: "wide: the stuck bag on B4; a washer, then a small coin rattle down the checker and CLUNK into the return cup" },
  { id: "inside", fromBar: 2, toBar: 4, what: "push into the checker: SIZE, MAGNET, WEIGHT, CASH/RETURN light up one a beat; a washer sticks to the magnet, is wiped off, CLUNK" },
  { id: "rule", fromBar: 4, toBar: 6, what: "one real coin, slowly on 8ths: passes SIZE, MAGNET, WEIGHT (a ding each), tips the cradle, into CASH: credit 1/2" },
  { id: "fakes", fromBar: 6, toBar: 10, what: "small coin (SIZE X), washer (MAGNET X), token (WEIGHT X), slug (MAGNET X): a CLUNK each" },
  { id: "build", fromBar: 10, toBar: 14, what: "the last coin passes, the cradle teeters and tips: credit 2/2; B4 pressed, the spiral turns, the bag teeters (snare roll)" },
  { id: "drop", fromBar: 14, toBar: 18, what: "the stuck bag falls, ours falls after it; they land, the flap swings, both shoot out onto the platform: 2 FOR 1" },
  { id: "turn", fromBar: 18, toBar: 20, what: "the bags skid apart and slide out of the shot; back to wide, the spiral turns once more and the next bag hangs over the edge: stuck again" },
];

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number; durationBeats: number; tone?: number };
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  events.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}
/** the lead plays the height of a contact: higher in the machine = a higher chord tone (the coin's fall is the phrase) */
const toneOfY = (y: number) => Math.max(0, Math.min(7, Math.round(((y - 14) / 22) * 7)));

// ---------------------------------------------------------------- coins: keyframed trips through the checker
type V3 = [number, number, number];
type Key = { beat: number; p: V3; drop?: boolean }; // drop: arrive with a gravity ease (falling onto this contact)
type Kind = "coin" | "washer" | "small" | "token" | "slug";
type Trip = { kind: Kind; keys: Key[] };
const trips: Trip[] = [];
type LampSet = { beat: number; lamp: number; state: "green" | "red" };
const lampSets: LampSet[] = [];
const tripStarts: number[] = [];
const magnetHolds: [number, number][] = []; // [from, to] beats a washer/slug is held by the magnet
const cradleMoves: { beat: number; tilt: number }[] = [{ beat: 0, tilt: MECH.cradleRest }];
const results: { beat: number; text: string; ok: boolean }[] = [];
const credits: { beat: number; credit: number }[] = [{ beat: 0, credit: 0 }];

const R = { coin: COIN_R, washer: 0.9, small: 0.55, token: 0.75, slug: COIN_R };
const on = (rail: { a: readonly number[]; b: readonly number[] }, t: number, r: number, z = MECH_Z): V3 => {
  const [x, y] = railPoint(rail, t);
  return [x, y + r + 0.2, z];
};
const ENTRY = (r: number): V3 => [MECH.entry[0], MECH.entry[1] - r, MECH_Z];
const SLOT_IN: V3 = [SLOT[0], SLOT[1], SLOT[2] + 0.6];
const CUP_P: V3 = [CUP[0], CUP[1] + 0.3, CUP[2]];
const RET_P = (r: number): V3 => [MECH.ret[0], MECH.ret[1] + r + 1.2, DEEP_Z];
const SLIDE_A = (r: number): V3 => [MECH.slide.a[0], MECH.slide.a[1] + r + 0.2, DEEP_Z];
const SLIDE_B = (r: number): V3 => [MECH.slide.b[0], MECH.slide.b[1] + r + 0.2, DEEP_Z];
const CRADLE_L = (r: number): V3 => [MECH.cradle[0] - 1.5, MECH.cradle[1] + r + 0.4, MECH_Z];
const CRADLE_R = (r: number): V3 => [MECH.cradle[0] + MECH.cradle[1] * 0 + 2.1, MECH.cradle[1] + r - 0.1, MECH_Z];
const CASH_IN: V3 = [MECH.cash[0], MECH.cash[1] + 2.4, MECH_Z];
const CASH_CHUTE: V3 = [MECH.cash[0] - 0.6, MECH.cash[1] + 4.6, MECH_Z];
const STICK = (r: number): V3 => { const [x, y] = railPoint(MECH.rail2, MECH.magnetAt); return [x, y + r + 1.1, MECH_Z - 0.2]; };

/** One coin's trip. `script` is a list of [beat offset, place, what]; `what` drives notes, lamps and results. */
type What = "slot" | "in" | "roll" | "gap-pass" | "gap-fail" | "mag-pass" | "mag-stick" | "wipe" | "cradle-pass" | "cradle-fail" | "teeter" | "tip" | "slide" | "ret" | "cup" | "cash" | "fall";
function trip(kind: Kind, b0: number, script: [number, V3, What][], slow = false) {
  tripStarts.push(b0);
  const keys: Key[] = [];
  const len = slow ? 0.42 : 0.22;
  for (const [off, p, what] of script) {
    const beat = b0 + off;
    const drop = ["in", "roll", "fall", "slide", "ret", "cup", "cash"].includes(what) && keys.length > 0 && p[1] < keys[keys.length - 1].p[1] - 1.2;
    keys.push({ beat, p, drop });
    const lead = (v = 0.8) => ev(beat, kind, what, "lead", len, v, { tone: toneOfY(p[1]) });
    switch (what) {
      case "slot": lead(1.0); break;
      case "in": case "roll": case "slide": case "fall": lead(); break;
      case "ret": break; // passing the return box on the way to the cup: no extra note
      case "gap-pass": lead(0.9); lampSets.push({ beat, lamp: 0, state: "green" }); ev(beat, "lamp-size", "pass", "ding", 0.4, 0.85); break;
      case "gap-fail": lead(1.0); lampSets.push({ beat, lamp: 0, state: "red" }); results.push({ beat: b0 + 3, text: "SIZE X", ok: false }); break;
      case "mag-pass": lead(0.9); lampSets.push({ beat, lamp: 1, state: "green" }); ev(beat, "lamp-magnet", "pass", "ding", 0.4, 0.85); break;
      case "mag-stick": lampSets.push({ beat, lamp: 1, state: "red" }); ev(beat, "magnet", "stick", "pops", 0.3, 1.0, { tone: 3 }); results.push({ beat: b0 + 3, text: "MAGNET X", ok: false }); break;
      case "wipe": lead(0.9); break;
      case "cradle-pass": lead(0.9); break;
      case "teeter": lead(0.85); break;
      case "tip": lampSets.push({ beat, lamp: 2, state: "green" }); ev(beat, "lamp-weight", "pass", "ding", 0.4, 0.95); cradleMoves.push({ beat, tilt: MECH.cradleTip }); break;
      case "cradle-fail": lead(1.0); lampSets.push({ beat, lamp: 2, state: "red" }); results.push({ beat: b0 + 3, text: "WEIGHT X", ok: false }); break;
      case "cup": ev(beat, "cup", "reject", "clunk", 0.22, 0.9); ev(beat, "cup", "reject", "clap", 0.3, 0.85); break;
      case "cash": {
        const c = credits[credits.length - 1].credit + 1;
        credits.push({ beat, credit: c });
        results.push({ beat, text: "OK", ok: true });
        ev(beat, "cashbox", "credit", "pops", 0.4, 1.0, { tone: 4 });
        cradleMoves.push({ beat: beat + 0.5, tilt: MECH.cradleRest });
        break;
      }
    }
  }
  trips.push({ kind, keys });
}
const r1 = (t: number, k: Kind) => on(MECH.rail1, t, R[k]);
const r2 = (t: number, k: Kind) => on(MECH.rail2, t, R[k]);

// bar 1: a washer (magnet), bar 2: a small coin (size), seen whole through the panel's window
trip("washer", 0, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.washer), "in"], [0.5, r1(0, "washer"), "roll"], [1, r1(MECH.gapAt, "washer"), "gap-pass"],
  [1.25, r1(1, "washer"), "roll"], [1.5, r2(0, "washer"), "roll"], [2, STICK(R.washer), "mag-stick"], [2.5, SLIDE_A(R.washer), "wipe"],
  [2.75, RET_P(R.washer), "ret"], [3, CUP_P, "cup"]]);
trip("small", 4, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.small), "in"], [0.5, r1(0, "small"), "roll"], [0.75, r1(0.25, "small"), "roll"],
  [1, r1(MECH.gapAt, "small"), "gap-fail"], [1.5, SLIDE_A(R.small), "fall"], [2, SLIDE_B(R.small), "slide"], [2.5, RET_P(R.small), "slide"],
  [3, CUP_P, "cup"]]);
// bar 3: the parts light up one a beat (pop) and blink three times (lead 16ths)
const LIGHT_UP = [8, 9, 10, 11];
LIGHT_UP.forEach((b, k) => {
  ev(b, `part${k}`, "light", "pops", 0.3, 1.0, { tone: [3, 4, 5, 4][k] });
  [0.25, 0.5, 0.75].forEach((s, j) => ev(b + s, `part${k}`, "blink", "lead", 0.2, 0.7, { tone: 2 + k + (j === 1 ? 1 : 0) }));
});
// bar 4: a washer, slowly (8ths), sticks to the magnet on beat 3, wiped off, CLUNK on the "and" of 4
trip("washer", 12, [[0, ENTRY(R.washer), "in"], [0.5, r1(0, "washer"), "roll"], [1, r1(MECH.gapAt, "washer"), "gap-pass"], [1.5, r2(0, "washer"), "roll"],
  [2, STICK(R.washer), "mag-stick"], [2.5, SLIDE_A(R.washer), "wipe"], [3, CUP_P, "cup"]], true);
// bars 5-6: the rule, one real coin on 8ths
trip("coin", 16, [[0, ENTRY(R.coin), "in"], [0.5, r1(0, "coin"), "roll"], [1, r1(0.22, "coin"), "roll"], [1.5, r1(MECH.gapAt, "coin"), "gap-pass"],
  [2, r1(0.72, "coin"), "roll"], [2.5, r1(1, "coin"), "roll"], [3, r2(0, "coin"), "roll"], [3.5, r2(0.25, "coin"), "roll"],
  [4, r2(MECH.magnetAt, "coin"), "mag-pass"], [4.5, r2(0.75, "coin"), "roll"], [5, r2(1, "coin"), "roll"], [5.5, CRADLE_L(R.coin), "cradle-pass"],
  [6, CRADLE_L(R.coin), "tip"], [6.5, CASH_CHUTE, "fall"], [7, CASH_IN, "cash"]], true);
// bars 7-10: the fakes, one a bar, each failing a different test
trip("small", 24, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.small), "in"], [0.5, r1(0, "small"), "roll"], [1, r1(MECH.gapAt, "small"), "gap-fail"],
  [1.5, SLIDE_A(R.small), "fall"], [1.75, SLIDE_B(R.small), "slide"], [2.5, RET_P(R.small), "slide"], [3, CUP_P, "cup"]]);
trip("washer", 28, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.washer), "in"], [0.5, r1(0, "washer"), "roll"], [1, r1(MECH.gapAt, "washer"), "gap-pass"],
  [1.25, r1(1, "washer"), "roll"], [1.5, r2(0, "washer"), "roll"], [2, STICK(R.washer), "mag-stick"], [2.5, SLIDE_A(R.washer), "wipe"],
  [2.75, SLIDE_B(R.washer), "slide"], [3, CUP_P, "cup"]]);
trip("token", 32, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.token), "in"], [0.5, r1(0, "token"), "roll"], [1, r1(MECH.gapAt, "token"), "gap-pass"],
  [1.25, r1(1, "token"), "roll"], [1.5, r2(0, "token"), "roll"], [2, r2(MECH.magnetAt, "token"), "mag-pass"], [2.25, r2(1, "token"), "roll"],
  [2.5, CRADLE_L(R.token), "cradle-fail"], [2.75, CRADLE_R(R.token), "slide"], [3, CUP_P, "cup"]]);
trip("slug", 36, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.slug), "in"], [0.5, r1(0, "slug"), "roll"], [0.75, r1(0.22, "slug"), "roll"],
  [1, r1(MECH.gapAt, "slug"), "gap-pass"], [1.25, r1(1, "slug"), "roll"], [1.5, r2(0, "slug"), "roll"], [1.75, r2(0.25, "slug"), "roll"],
  [2, STICK(R.slug), "mag-stick"], [2.5, SLIDE_A(R.slug), "wipe"], [2.75, SLIDE_B(R.slug), "slide"], [3, CUP_P, "cup"]]);
// bars 11-12: the last real coin; the cradle teeters on beats 1-3 of bar 12 and tips on beat 4
trip("coin", 40, [[0, SLOT_IN, "slot"], [0.25, ENTRY(R.coin), "in"], [0.5, r1(0, "coin"), "roll"], [1, r1(0.22, "coin"), "roll"],
  [1.5, r1(MECH.gapAt, "coin"), "gap-pass"], [2, r1(1, "coin"), "roll"], [2.5, r2(0, "coin"), "roll"], [3, r2(MECH.magnetAt, "coin"), "mag-pass"],
  [3.5, r2(1, "coin"), "roll"], [4, CRADLE_L(R.coin), "cradle-pass"], [5, CRADLE_L(R.coin), "teeter"], [6, CRADLE_L(R.coin), "teeter"],
  [7, CRADLE_L(R.coin), "tip"], [7.5, CASH_CHUTE, "fall"], [8, CASH_IN, "cash"]]);
// the cradle rocks: down a little, back, down more (beats 44, 45, 46)
cradleMoves.push({ beat: 44, tilt: 0.12 }, { beat: 45, tilt: -0.04 }, { beat: 46, tilt: 0.2 });
cradleMoves.sort((a, b) => a.beat - b.beat);
// magnet holds: from the stick to the wipe
for (const t of trips) {
  const k = t.keys.findIndex((q, i) => i > 0 && Math.abs(q.p[2] - (MECH_Z - 0.2)) < 1e-6);
  if (k >= 0) magnetHolds.push([t.keys[k].beat, t.keys[k + 1].beat]);
}
for (const t of trips) for (let i = 1; i < t.keys.length; i++) if (t.keys[i].beat <= t.keys[i - 1].beat) throw new Error(`trip ${t.kind}: keys out of order`);

// ---------------------------------------------------------------- B4: keypad, the spiral, the bags
const KEY_B = 49, KEY_4 = 49.5;
ev(KEY_B, "keypad", "B", "pops", 0.3, 0.9, { tone: 3 });
ev(KEY_4, "keypad", "3", "pops", 0.3, 0.9, { tone: 4 });
credits.push({ beat: KEY_4, credit: 0 });
// spiral clicks: [beat, turn fraction]; one full turn (bars 13-15), a second one in bar 20 (the overrun)
const SPIRAL: [number, number][] = [[50, 0.25], [51, 0.25], [52, 0.25], [54, 1 / 32], [54.5, 1 / 32], [55, 1 / 32], [55.5, 1 / 32], [56, 0.125],
  [76, 0.25], [77, 0.25], [78, 0.25], [79, 0.25]];
const spiralTurns = SPIRAL.reduce((s, [, d]) => s + d, 0);
if (Math.abs(spiralTurns - 2) > 1e-9) throw new Error(`spiral turns ${spiralTurns}, must be 2 (loop)`);
SPIRAL.forEach(([b, d], k) => {
  if (d === 1 / 32) ev(b, "spiral", "jitter", "roll", 0.25, 0.5 + k * 0.05);
  else ev(b, "spiral", "click", "lead", 0.42, 0.95, { tone: b < 60 ? [2, 3, 4, 6][k % 4] : [4, 3, 2, 1][k - 8] });
});
// snare rolls: the cradle teetering (bar 12, beats 3-4) and the spiral jittering (bar 14, beats 3-4)
for (let k = 0; k < 8; k++) ev(46 + k * 0.25, "cradle", "teeter", "roll", 0.12, 0.35 + k * 0.07);
for (let k = 0; k < 8; k++) if (k % 2) ev(54 + k * 0.25, "spiral", "jitter", "roll", 0.12, 0.45 + k * 0.07);
// bags in B4: ids 0-4 start in slots 0.6..4.6 (4 = the stuck one, hanging); refills r1, r2 slide in from the back
type BagPlan = { start: number; fallAt?: number; enter?: [number, number] };
const BAGS: BagPlan[] = [{ start: 0.6 }, { start: 1.6 }, { start: 2.6 }, { start: 3.6, fallAt: 58 }, { start: 4.6, fallAt: 56 },
  { start: -0.4, enter: [50, 56] }, { start: -0.4, enter: [76, 79.25] }];
const STUCK = 4, OURS = 3;
// fall paths (world): hanging -> row C edge -> row D edge -> the bin; then bounce, flap, out onto the platform
const bx = COL_X[B4.col], hangY = ROW_Y[B4.row] + 2.0 - 0.9;
const FALL: Record<number, Key[]> = {
  [STUCK]: [{ beat: 56, p: [bx, hangY, slotZ(5.0)] }, { beat: 57, p: [bx - 0.8, 28.2, 7.0], drop: true }, { beat: 58, p: [bx + 0.6, 21.0, 7.2], drop: true },
    { beat: 60, p: [bx - 1.4, BIN_Y, 7.0], drop: true }],
  [OURS]: [{ beat: 58, p: [bx, hangY, slotZ(4.6)] }, { beat: 59, p: [bx + 0.8, 28.0, 7.1], drop: true }, { beat: 59.5, p: [bx - 0.2, 21.4, 7.2], drop: true },
    { beat: 60, p: [bx + 1.2, BIN_Y + 0.3, 6.8], drop: true }],
};
ev(56, "stuck-bag", "falls", "chord", 0.9, 1.0); ev(56, "stuck-bag", "falls", "clap", 0.3, 0.9);
ev(58, "our-bag", "falls", "chord", 0.9, 0.95);
for (const id of [STUCK, OURS]) for (const k of FALL[id].slice(1, -1)) ev(k.beat, id === STUCK ? "stuck-bag" : "our-bag", "edge", "lead", 0.42, 0.95, { tone: toneOfY(k.p[1]) });
ev(60, "bags", "land", "chord", 0.6, 1.0); ev(60, "bags", "land", "clap", 0.3, 1.0);
const BIN_HOPS = [60.25, 60.5, 60.75, 61, 61.5];
BIN_HOPS.forEach((b, k) => ev(b, "bags", "hop", "lead", 0.2, 0.9 - k * 0.08, { tone: [2, 1, 2, 0, 1][k] }));
const FLAP_OPEN = 62, SHOOT = 64, LAND_FLOOR = [66, 66.5], FLOOR_HOPS = [67, 67.5, 68, 68.5];
ev(FLAP_OPEN, "flap", "swing", "pops", 0.4, 1.0, { tone: 3 });
ev(SHOOT, "bags", "shoot-out", "chord", 0.9, 1.0); ev(SHOOT, "bags", "shoot-out", "clap", 0.3, 1.0);
for (let k = 1; k < 8; k++) ev(SHOOT + k * 0.25, "bags", "tumble", "lead", 0.2, 0.85, { tone: [3, 4, 5, 6, 5, 4, 3, 2][k] });
LAND_FLOOR.forEach((b, k) => ev(b, k ? "our-bag" : "stuck-bag", "land-floor", "lead", 0.42, 1.0, { tone: [1, 0][k] }));
FLOOR_HOPS.forEach((b, k) => ev(b, "bags", "floor-hop", "lead", 0.42, 0.85 - 0.05 * k, { tone: [3, 2, 4, 2][k] }));
// the display flashes 2 FOR 1 on the beats of bar 18
const FLASH = [68, 69, 70, 71];
FLASH.forEach((b, k) => ev(b, "display", "2for1", "pops", 0.3, 0.95, { tone: [3, 4, 5, 4][k] }));
ev(68, "bags", "settle", "chord", 0.6, 0.85);
// bar 19: the bags skid apart across the tiles (a tile seam each 16th) and slide out of the shot, one each side
const SKID = Array.from({ length: 11 }, (_, k) => 72 + k * 0.25);
SKID.forEach((b, k) => ev(b, "bags", "skid", "lead", 0.2, k % 4 === 0 ? 0.95 : 0.75, { tone: [6, 5, 6, 4, 5, 4, 5, 3, 4, 3, 2][k] }));
const OFF_EDGE = [75, 75.5];
OFF_EDGE.forEach((b, k) => ev(b, k ? "our-bag" : "stuck-bag", "off-edge", "lead", 0.42, 0.9, { tone: [1, 0][k] }));
const FLOOR: Record<number, V3[]> = { // landing spot in front of the machine, then the edge of the floor shot
  [STUCK]: [[-3, 1.1, 14], [-12, 1.1, 17]],
  [OURS]: [[4, 1.3, 15], [13, 1.3, 18]],
};

// ---------------------------------------------------------------- the grid parts
const KICK_OFF = [54, 55];
const halfTime = (b: number) => b >= 16 && b < 24;
const drop = (b: number) => b >= 56 && b < 72;
for (let b = 0; b < BEATS; b++) {
  if (KICK_OFF.includes(b)) continue;
  ev(b, "header", "pulse", "kick", 1, 1.0);
  if (drop(b) && b % 4 === 3) ev(b + 0.5, "header", "pulse", "kick", 0.5, 0.9);
  // bass: the LED strip on the machine's edge blinks after each kick (the off-beat rumble)
  ev(b + 0.5, "leds", "blink", "bass", 0.2, 0.95, { tone: 1 });
  if (!halfTime(b)) ev(b + 0.75, "leds", "blink", "bass", 0.2, 0.85, { tone: 0 });
  // hats: the INSERT COIN arrows blink on the 16ths, accented on the off-beat
  for (const s of [0, 0.25, 0.5, 0.75]) ev(b + s, "arrows", "blink", "hats", 0.05, s === 0.5 ? 0.85 : s === 0 && drop(b) ? 0.5 : 0.35);
}
// mids: the cash box glows with the chord from bar 3; it flashes on the off-beats in the drop
for (let bar = 2; bar < BARS; bar++) {
  const b0 = bar * 4;
  if (bar >= 14 && bar < 18) for (let k = 0; k < 4; k++) ev(b0 + k + 0.5, "cashbox", "flash", "mid", 0.3, 0.8);
  else ev(b0, "cashbox", "glow", "mid", 4, 0.35);
}

// ---------------------------------------------------------------- states over time
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** position along keyframes at beat b: drops accelerate (t^2), rolls are linear; exact at every key */
function along(keys: Key[], b: number): V3 | null {
  if (b < keys[0].beat) return null;
  for (let i = 0; i < keys.length - 1; i++) {
    const k0 = keys[i], k1 = keys[i + 1];
    if (b < k1.beat) { const t = (b - k0.beat) / (k1.beat - k0.beat); return lerpV(k0.p, k1.p, k1.drop ? t * t : t); }
  }
  return keys[keys.length - 1].p;
}
const camKeys: [number, string][] = [[0, "wide"], [4, "wide"], [10, "mech"], [48, "mech"], [50, "b4"], [56, "b4"], [58, "front"], [62, "front"], [65, "floor"], [74, "floor"], [77, "wide"], [80, "wide"]];
function camAt(b: number): { a: string; b: string; t: number } {
  for (let k = 0; k < camKeys.length - 1; k++) {
    const [b0, s0] = camKeys[k], [b1, s1] = camKeys[k + 1];
    if (b >= b0 && b < b1) { const x = (b - b0) / (b1 - b0); return { a: s0, b: s1, t: r3(x * x * (3 - 2 * x)) }; }
  }
  return { a: "wide", b: "wide", t: 0 };
}
/** stepped value: the sum of deltas whose beat has passed, each eased over tw frames */
function stepped(f: number, steps: [number, number][], tw = 3) {
  let v = 0;
  for (const [b, d] of steps) { const fb = frameOf(b); if (f >= fb) v += d * ease((f - fb + 1) / tw); }
  return v;
}
const pulse = (f: number, inst: string, tau: number) => {
  let v = 0;
  for (const e of events) if (e.instrument === inst && e.frame <= f && f - e.frame < 4 * tau) v = Math.max(v, Math.exp(-(f - e.frame) / tau) * e.velocity);
  return r3(v);
};
const flashAt = (f: number, beats: number[], len = 10) => { const hit = beats.map(frameOf).filter((fb) => f >= fb && f - fb < len); return hit.length ? r3(1 - (f - hit[hit.length - 1]) / len) : 0; };

type Bag = { v: number; p: V3; r: V3 };
type Frame = Record<string, unknown>;
const frames: Frame[] = [];
const ROT = { 0: [0, 0, 0] as V3 };
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  // the coin in flight (at most one at a time); spin = distance rolled
  let coin: { k: Kind; p: V3; spin: number } | null = null;
  for (const t of trips) {
    const last = t.keys[t.keys.length - 1];
    if (b >= t.keys[0].beat && f <= frameOf(last.beat) + 3) {
      const p = along(t.keys, b)!;
      coin = { k: t.kind, p: p.map(r3) as V3, spin: r3((b - t.keys[0].beat) * 4.5) };
    }
  }
  // lamps: reset at each trip start, then set by its tests
  const tripStart = [...tripStarts].reverse().find((s) => s <= b) ?? -1;
  const lamps = [0, 1, 2].map((l) => {
    if (b >= 48) return "off";
    const s = [...lampSets].reverse().find((q) => q.lamp === l && q.beat <= b && q.beat >= tripStart);
    return s ? s.state : "off";
  });
  const magnet = magnetHolds.some(([a, c]) => b >= a && b < c) ? 1 : 0;
  // cradle: eased toward the latest target over 4 frames
  let tilt = MECH.cradleRest;
  for (let i = 0; i < cradleMoves.length; i++) {
    const m = cradleMoves[i];
    if (frameOf(m.beat) <= f) { const prev = i ? cradleMoves[i - 1].tilt : MECH.cradleRest; tilt = lerp(prev, m.tilt, ease((f - frameOf(m.beat) + 1) / 4)); }
  }
  // the B4 spiral and its bags
  const turns = stepped(f, SPIRAL); // 0..2
  const spiralTurn1 = stepped(f, SPIRAL.filter(([bb]) => bb < 60));
  const spiralTurn2 = stepped(f, SPIRAL.filter(([bb]) => bb >= 60));
  const bags: Bag[] = BAGS.map((g, id) => {
    let s = g.start;
    if (id <= STUCK) s += spiralTurn1 + spiralTurn2;
    else if (id === 5) s += spiralTurn1 + spiralTurn2;
    else s += spiralTurn2;
    if (id === STUCK) s = Math.min(s, 5.0);
    let zExtra = 0;
    if (g.enter) { const [e0, e1] = g.enter; zExtra = b < e0 ? -2.2 : -2.2 * (1 - clamp01((b - e0) / (e1 - e0))); }
    const o = clamp01((s - 4) / 0.6);
    let p: V3 = [bx, ROW_Y[B4.row] + 2.0 - 0.9 * o, slotZ(s) + zExtra];
    let r: V3 = [0.55 * o, 0, 0.06 * o];
    let v = g.enter && b < g.enter[0] ? 0 : 1;
    if (g.fallAt !== undefined && b >= g.fallAt) {
      const keys = FALL[id];
      const fl = FLOOR[id];
      const t0 = b - g.fallAt;
      if (b < 60) { p = along(keys, b)!; r = [0.55 + t0 * 1.9, t0 * 0.7 * (id === STUCK ? 1 : -1), t0 * 0.9]; }
      else if (b < SHOOT) {
        const hop = BIN_HOPS.filter((h) => h <= b).length < BIN_HOPS.length ? Math.abs(Math.sin(Math.PI * (b - 60) * 4)) * 0.8 * Math.exp(-(b - 60)) : 0;
        p = [keys[keys.length - 1].p[0], keys[keys.length - 1].p[1] + hop, keys[keys.length - 1].p[2]];
        r = [Math.PI / 2, id === STUCK ? 0.3 : -0.4, 0];
      } else {
        const land = LAND_FLOOR[id === STUCK ? 0 : 1];
        const edge = OFF_EDGE[id === STUCK ? 0 : 1];
        const binP = keys[keys.length - 1].p;
        if (b < land) { // the arc out through the flap onto the platform
          const t = (b - SHOOT) / (land - SHOOT);
          p = [lerp(binP[0], fl[0][0], t), lerp(binP[1], fl[0][1], t) + 14 * t * (1 - t) * 1.6, lerp(binP[2] + 2, fl[0][2], t)];
          r = [Math.PI / 2 + t * 7, t * 3 * (id === STUCK ? 1 : -1), t * 2];
        } else if (b < 72) { // lying on the floor, small hops
          const hop = b < 69 ? Math.abs(Math.sin(Math.PI * (b - land) * 2)) * 1.2 * Math.exp(-(b - land) * 1.2) : 0;
          p = [fl[0][0], fl[0][1] + hop, fl[0][2]];
          r = [Math.PI / 2, id === STUCK ? 0.8 : -0.5, 0];
        } else if (b < edge) { // skidding to the edge
          const t = (b - 72) / (edge - 72);
          p = lerpV(fl[0], fl[1], t);
          r = [Math.PI / 2, (id === STUCK ? 0.8 : -0.5) + t * 1.5, 0];
        } else { // sliding on out of the shot (it crosses the frame edge on its beat), then gone
          const t = (b - 72) / (edge - 72);
          p = lerpV(fl[0], fl[1], t);
          r = [Math.PI / 2, (id === STUCK ? 0.8 : -0.5) + t * 1.5, 0];
          if (b > edge + 0.5) v = 0;
        }
      }
    }
    return { v, p: p.map(r3) as V3, r: r.map(r3) as V3 };
  });
  const credit = [...credits].reverse().find((c) => c.beat <= b)!.credit;
  const res = [...results].reverse().find((q) => q.beat <= b);
  const flap = b >= FLAP_OPEN && b < SHOOT + 2.5 ? r3(ease((f - frameOf(FLAP_OPEN) + 1) / 4) * 1.1) : b >= SHOOT + 2.5 && b < 70 ? r3(1.1 * (1 - ease((b - SHOOT - 2.5) * 2))) : 0;
  // the panel plate: a smoked window over the checker in the wide shots; gone in the close-up
  const plate = b < 6 ? 0.35 : b < 10 ? r3(0.35 * (1 - (b - 6) / 4)) : b < 48 ? 0 : b < 50 ? r3(0.35 * (b - 48) / 2) : 0.35;
  const labels = b >= 8 && b < 48 ? LIGHT_UP.map((lb) => (b >= lb ? 1 : 0)) : [0, 0, 0, 0];
  const display = b >= KEY_B && b < 56 ? (b >= KEY_4 ? "B3" : "B") : b >= 64 && b < 72 ? "2FOR1" : `${credit}/2`;
  frames.push({
    cam: camAt(b), plate, coin, lamps, magnet, cradle: r3(tilt), spiral: r3(turns), bags, credit, labels,
    result: res ? res.text : "", resultOk: res ? res.ok : false, resultFlash: flashAt(f, results.map((q) => q.beat)),
    display, displayFlash: flashAt(f, FLASH, 6), keyFlash: flashAt(f, [KEY_B, KEY_4], 6), flap,
    lampFlash: flashAt(f, LIGHT_UP.flatMap((lb) => [lb, lb + 0.25, lb + 0.5, lb + 0.75]), 3),
    header: pulse(f, "kick", 4), leds: pulse(f, "bass", 2), arrows: pulse(f, "hats", 1.5), cash: pulse(f, "mid", 6),
    jitter: r3(flashAt(f, SPIRAL.filter(([, d]) => d === 1 / 32).map(([bb]) => bb), 3)),
  });
}
void ROT;
void SPIRAL_PITCH;

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
if (credits[credits.length - 1].credit !== 0 || Math.max(...credits.map((c) => c.credit)) !== 2) throw new Error("credit must reach 2/2 and reset");
const f0 = JSON.stringify((frames[0].bags as Bag[]).filter((g) => g.v).map((g) => g.p[2]).sort());
const fl = JSON.stringify((frames[TOTAL_FRAMES - 1].bags as Bag[]).filter((g) => g.v).map((g) => g.p[2]).sort());
console.log("B4 bag z at frame 0:", f0, "\n         last frame:", fl);
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/vending-machine", { recursive: true });
writeFileSync("public/vending-machine/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 23,
  chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, frames, events,
}));
for (const s of sections) console.log(`${s.id.padEnd(6)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(16)} | ${s.what}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
console.log("results: " + results.map((r) => `${r.beat}:${r.text}`).join("  "));
