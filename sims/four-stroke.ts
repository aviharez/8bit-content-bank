// Inside Your Engine: one cylinder's four strokes, slowly, then all four cylinders taking turns. Plan: docs/plans/four-stroke.md.
//
// Clock: 138.46 BPM (1800/13) at 30 fps = 13 frames a beat. 16 bars = 64 beats = 832 frames = 27.7 s.
// Beat is the time authority; an event's frame is the nearest one (16ths sit 3.25 frames apart).
// The crank turns at a constant speed inside a section, so every stroke (half a crank turn) starts on the grid:
// a stroke per 2 beats in bars 1-4 (one cylinder), per beat in bars 5-8 (four), per 8th in 9-10, per 16th in 11-14
// (redline; the drop is 13-14), per 2 beats again in 15-16 (back to cylinder 1). The picture is always 23.1x slower
// than the engine the RPM readout names (800 RPM = a stroke per 2 beats).
// Inline-4, firing order 1-3-4-2: cylinder 1 fires at crank angle 0, 3 at pi, 4 at 2 pi, 2 at 3 pi.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 1800 / 13;
export const FPB = 13;
export const BARS = 16;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 832
const frameOf = (beat: number) => Math.ceil(beat * FPB - 0.5);
const r3 = (x: number) => Math.round(x * 1000) / 1000;

// G Phrygian. One chord a bar.
const CHORD_OF_BAR = ["Gm", "Gm", "Ab", "Ab", "Eb", "Cm", "Bb", "Ab", "Gm", "Ab", "Eb", "Ab", "Gm", "Ab", "Cm", "Ab"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  Gm: { root: 7, tones: [7, 10, 2] }, Ab: { root: 8, tones: [8, 0, 3] }, Eb: { root: 3, tones: [3, 7, 10] },
  Cm: { root: 0, tones: [0, 3, 7] }, Bb: { root: 10, tones: [10, 2, 5] },
};
const sections = [
  { id: "one", fromBar: 0, toBar: 4, what: "cylinder 1 alone, a stroke per 2 beats: BOOM PUSH PULL SQUEEZE, twice; hook A" },
  { id: "four", fromBar: 4, toBar: 8, what: "the block cuts open: four cylinders, a stroke per beat, firing 1-3-4-2; hook B" },
  { id: "rev", fromBar: 8, toBar: 10, what: "3,200 RPM: a stroke per 8th, off-beat sparks pulse; hook C" },
  { id: "climb", fromBar: 10, toBar: 12, what: "6,400 RPM: a stroke per 16th, the block heats up, snare roll on the sparks; hook C' rising" },
  { id: "drop", fromBar: 12, toBar: 14, what: "REDLINE: every exhaust stroke shoots a flame out of its stack, the block glows red; hook D" },
  { id: "turn", fromBar: 14, toBar: 16, what: "back to 800 RPM: the block closes on cylinder 1, one slow cycle into the first BOOM; hook A answer" },
];

// crank sections: [from beat, to beat, beats per stroke, RPM it stands for]
const SEGS: [number, number, number, number][] = [[0, 16, 2, 800], [16, 32, 1, 1600], [32, 40, 0.5, 3200], [40, 56, 0.25, 6400], [56, 64, 2, 800]];
const SLOWMO = 23.1;
/** Crank angle of cylinder 1, in strokes (1 = half a turn): integer at every stroke start. */
function strokesAt(b: number) {
  let s = 0;
  for (const [b0, b1, len] of SEGS) {
    if (b <= b0) break;
    s += (Math.min(b, b1) - b0) / len;
  }
  return s;
}
const segAt = (b: number) => SEGS.find(([b0, b1]) => b >= b0 && b < b1) ?? SEGS[SEGS.length - 1];
const OFF = [0, 3, 1, 2]; // cylinder i (0 = cylinder 1) fires when the crank has done OFF[i] strokes past cylinder 1's
export const STROKES = ["BOOM", "PUSH", "PULL", "SQUEEZE"] as const;
const strokeOf = (cyl: number, k: number) => (((k - OFF[cyl]) % 4) + 4) % 4;
const FOUR_FROM = 16, FOUR_TO = 56; // beats the other three cylinders are open (and running with cylinder 1)
const bothFour = (b: number) => b >= FOUR_FROM && b < FOUR_TO;
const secAt = (b: number) => sections.find((x) => b >= x.fromBar * 4 && b < x.toBar * 4)!.id;
const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9;
// cylinder 1's gas is the melody: the tone (chord-tone index) of each blob note, by section
const DROP_D = [[4, 2, 3], [4, 2, 5], [4, 2, 3], [6, 5, 3], [4, 2, 3], [4, 2, 5], [7, 6, 5], [4, 3, 2]];
function leadPattern(sec: string, st: string, b: number): [number[], number[], number] | undefined {
  if (sec === "one" || sec === "turn") {
    const ans = sec === "turn";
    return ({ PUSH: [[0, 0.5, 1, 1.5], [6, 5, 4, 3], 0.4], PULL: [[0, 0.5, 1, 1.5], ans ? [0, 2, 1, 3] : [0, 1, 2, 3], 0.4],
      SQUEEZE: [[0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75], ans ? [3, 4, 3, 4, 5, 6, 5, 6] : [3, 3, 4, 4, 5, 5, 6, 6], 0.2] } as Record<string, [number[], number[], number]>)[st];
  }
  if (sec === "four") return ({ PUSH: [[0, 0.5], [5, 3], 0.4], PULL: [[0, 0.5], [0, 2], 0.4], SQUEEZE: [[0, 0.25, 0.5, 0.75], [3, 4, 5, 6], 0.2] } as Record<string, [number[], number[], number]>)[st];
  if (sec === "rev") { // a cycle every 2 beats: one blob out, one in, two squeezed 16ths
    const c = Math.floor((b - 32) / 2) % 4;
    return ({ PUSH: [[0], [[5, 6, 5, 7][c]], 0.4], PULL: [[0], [[2, 3, 2, 4][c]], 0.4], SQUEEZE: [[0, 0.25], [[3, 4, 3, 5][c], [4, 5, 4, 6][c]], 0.2] } as Record<string, [number[], number[], number]>)[st];
  }
  // climb and drop: a stroke per 16th, one note per stroke (BOOM rests: the fire chord plays)
  const j = Math.floor(b - (sec === "climb" ? 40 : 48));
  const k = st === "PUSH" ? 0 : st === "PULL" ? 1 : st === "SQUEEZE" ? 2 : -1;
  if (k < 0) return undefined;
  const base = 1 + Math.floor(j / 2);
  return [[0], [sec === "climb" ? base + k : DROP_D[j][k]], 0.2];
}

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number; durationBeats: number;
  cyl?: number; tone?: number };
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  events.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}

// every stroke start
for (let b = 0; b < BEATS - 1e-9;) {
  const [, , len] = segAt(b);
  const k = Math.round(strokesAt(b));
  const four = bothFour(b);
  const sec = secAt(b);
  const fast = sec === "rev" || sec === "climb" || sec === "drop";
  const beatInBar = Math.round((b % 4) * 4) / 4;
  for (let c = 0; c < 4; c++) {
    if (!four && c > 0) continue; // bars 1-4 and 15-16: only cylinder 1 is open
    const st = STROKES[strokeOf(c, k)];
    const cyl = `cyl${c + 1}`;
    // the kick: a stroke starting in cylinder 1 alone (spark / exhaust opens / intake opens / intake shuts); with four, the spark on the beat
    if (!four) ev(b, cyl, st === "BOOM" ? "spark" : st === "PUSH" ? "exhaust-open" : st === "PULL" ? "intake-open" : "intake-shut", "kick", 0.3, st === "BOOM" ? 1.0 : 0.85, { cyl: c });
    if (st === "BOOM") {
      if (four && isInt(b)) ev(b, cyl, "spark", "kick", 0.3, 1.0, { cyl: c });
      // the spark on beats 2 and 4 (inner cylinders 3 and 2 in bars 5-8, cylinder 4 in 9-10, cylinder 1 at redline)
      if (four && sec !== "climb" && (beatInBar === 1 || beatInBar === 3)) ev(b, cyl, "spark", "clap", 0.3, 0.9, { cyl: c });
      // the climb: a snare roll on the sparks, 8ths then 16ths, louder as the block heats
      if (sec === "climb" && (b >= 44 || isInt(b * 2))) ev(b, cyl, "spark", "snare", 0.2, 0.5 + 0.5 * ((b - 40) / 8), { cyl: c });
      // cylinder 1's fireball: the fire chord (it rests in the climb, where the snare rides the sparks)
      if (c === 0 && sec !== "climb") ev(b, cyl, "fireball", "stab", Math.max(len, 0.25), 1.0, { cyl: c });
      // the fireball pulses on the off-beats as it shoves the piston down; at speed, the spark on the off-beat pulses
      if (!fast) for (let o = 0.5; o < len; o += 1) ev(b + o, cyl, "pulse", "pulse", 0.4, 1.0, { cyl: c });
      else if (isInt(b * 2) && !isInt(b)) ev(b, cyl, "pulse", "pulse", 0.4, 1.0, { cyl: c });
    }
    if (c === 0) {
      const p = leadPattern(sec, st, b);
      if (p) p[0].forEach((o, i) => {
        const action = st === "PUSH" ? "blob-out" : st === "PULL" ? "blob-in" : "squeeze";
        ev(b + o, cyl, action, "lead", p[2], i === 0 ? 1.0 : 0.85, { cyl: c, tone: p[1][i] });
        if (st === "PUSH" && !four) ev(b + o, `pipe${c + 1}`, "puff", "hats", 0.1, 0.8, { cyl: c }); // alone: each blob puffs out of the pipe
      });
    }
    // four: one puff per exhaust stroke on the off-beat; at speed every exhaust stroke puffs as it opens (a flame at redline)
    if (four && st === "PUSH") {
      if (!fast) ev(b + 0.5, `pipe${c + 1}`, "puff", "hats", 0.1, 0.8, { cyl: c });
      else ev(b, `pipe${c + 1}`, sec === "drop" ? "flame" : "puff", "hats", 0.1, isInt(b * 2) && !isInt(b) ? 0.9 : 0.6, { cyl: c });
    }
  }
  b += len;
}
// cylinder 1's crank pulley carries 8 timing bolts, 45 degrees apart: the bolt at the pointer lights on the 8th/16th
// grid (every quarter stroke while it turns slowly, every 16th at speed): the rolling bass, an octave up on every other
let nBolt = 0;
for (let b = 0; b < BEATS - 1e-9;) {
  const [, , len] = segAt(b);
  const step = Math.max(len / 4, 0.25);
  ev(b, "pulley", "mark", "bass", step, nBolt % 2 ? 0.8 : 1.0, { tone: nBolt % 2 });
  nBolt++;
  b += step;
}
// the exhaust stacks glow hot while the engine runs, hotter as it revs: a held chord per bar
const PAD_V = [0.65, 0.65, 0.65, 0.65, 0.9, 0.9, 0.9, 0.9, 0.95, 0.95, 1.0, 1.0, 1.0, 1.0, 0.65, 0.65];
for (let bar = 0; bar < BARS; bar++) ev(bar * 4, "stacks", "glow", "pad", 4, PAD_V[bar]);
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));

// ---------------------------------------------------------------- per-frame state (the scene draws only this + the events)
const ease = (t: number) => t * t * (3 - 2 * t);
/** Camera keys: frame, [distance, tilt, target x, target y, yaw]. Cylinder 1 sits at x = -22.5. */
const ONE = [108, 0.1, -22.5, 15, 0.22], FOUR = [190, 0.3, 4, 17, 0.45], CLIMB = [165, 0.3, 4, 16, 0.45], DROP = [205, 0.22, 4, 20, 0.36];
// bars 5-8 pull back to all four; the climb creeps in; a cut on the drop's downbeat; bar 15 dives back into cylinder 1
const camKeys: [number, number[]][] = [[0, ONE], [frameOf(15), ONE], [frameOf(17), FOUR], [frameOf(40), FOUR], [frameOf(48) - 1, CLIMB],
  [frameOf(48), DROP], [frameOf(56), DROP], [frameOf(59), ONE], [TOTAL_FRAMES, ONE]];
function camAt(f: number) {
  for (let k = 0; k < camKeys.length - 1; k++) {
    const [f0, a] = camKeys[k], [f1, b] = camKeys[k + 1];
    if (f >= f0 && f <= f1) { const t = f1 === f0 ? 1 : ease((f - f0) / (f1 - f0)); return a.map((v, i) => r3(v + (b[i] - v) * t)); }
  }
  return ONE;
}
type Frame = { s: number; open: boolean; rpm: number; sec: string; heat: number; fired: number; firedAge: number; cam: number[] };
const frames: Frame[] = [];
const kicks = events.filter((e) => e.instrument === "kick");
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  const s = strokesAt(b);
  const four = bothFour(b); // the covers close on bar 15's BOOM, as the camera dives back into cylinder 1
  const sec = secAt(b);
  // the block's heat: it builds through the climb, red-hot at redline, cooling once the revs drop
  const heat = sec === "climb" ? 0.6 * ((b - 40) / 8) : sec === "drop" ? 1 : sec === "turn" ? Math.exp(-(b - 56) / 1.2) : 0;
  // the cylinder that fired at the last stroke start (one fires every stroke: the one OFF strokes behind cylinder 1)
  const k = Math.floor(s + 1e-9);
  let fk = f;
  while (fk > 0 && Math.floor(strokesAt((fk - 1) / FPB) + 1e-9) === k) fk--;
  frames.push({
    s: r3(s), open: four, rpm: segAt(b)[3], sec, heat: r3(heat),
    fired: OFF.indexOf(((k % 4) + 4) % 4), firedAge: f - fk, cam: camAt(f),
  });
}

// ---------------------------------------------------------------- checks
for (const e of events) if (e.beat < 0 || e.beat >= BEATS || e.frame !== frameOf(e.beat)) throw new Error(`event ${e.id} out of range`);
if (Math.abs(strokesAt(BEATS) % 4) > 1e-9) throw new Error(`loop: the crank ends ${strokesAt(BEATS)} strokes in, not on cylinder 1's BOOM`);
const sparks = kicks.filter((e) => e.action === "spark" && e.beat >= FOUR_FROM).map((e) => e.cyl! + 1).slice(0, 4).join("-");
if (sparks !== "1-3-4-2") throw new Error(`firing order ${sparks}`);

mkdirSync("public/four-stroke", { recursive: true });
writeFileSync("public/four-stroke/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 7,
  chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, slowmo: SLOWMO, off: OFF, strokes: STROKES, fourFrom: frameOf(FOUR_FROM), frames, events,
}));

for (const s of sections) console.log(`${s.id.padEnd(5)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(14)} | ${s.what}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + ["kick", "clap", "snare", "stab", "pulse", "bass", "pad", "lead", "hats"].map((i) => `${i} ${count(i)}`).join(", "));
console.log(`firing order from bar 5: ${sparks}`);
