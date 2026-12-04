// Crack the Code: a 4-dial combination padlock on a treasure chest. Plan: docs/plans/combo-lock.md.
//
// Clock: 163.64 BPM (1800/11) at 30 fps = 11 frames a beat. 24 bars = 96 beats = 1056 frames = 35.2 s.
// Beat is the time authority: every event has an exact beat; its frame is the nearest one (16ths sit 2.75 frames
// apart, so a 16th is drawn at most half a frame off). Staged mechanics (entertainment rules): the wheels click on
// the grid, each click lands (detent) on its event frame, the shackle's lugs hit the sleeves on the beat.
//
// Each wheel shows a digit; it lets its lug pass only at the code digit (its notch faces the lug). Code 3 7 0 5.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 1800 / 11;
export const FPB = 11;
export const BARS = 22;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1056
export const CODE = [3, 7, 0, 5];
// nearest frame; a half frame (an off-beat 8th at 5.5 frames) rounds down, so the picture leads the sound by half a frame
const frameOf = (beat: number) => Math.ceil(beat * FPB - 0.5);
const mod10 = (x: number) => ((Math.round(x) % 10) + 10) % 10;

// B Phrygian dominant. One chord a bar.
const CHORD_OF_BAR = ["B", "B", "C", "B", "Em", "Em", "Am", "Am", "Am", "C", "Em", "C", "B", "C", "Am", "C", "Em", "Am", "B", "C", "B", "C"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  B: { root: 11, tones: [11, 3, 6] }, C: { root: 0, tones: [0, 4, 7] }, Am: { root: 9, tones: [9, 0, 4] }, Em: { root: 4, tones: [4, 7, 11] },
};
const sections = [
  { id: "tries", fromBar: 0, toBar: 4, what: "code 1 2 3 4, CLUNK; code 9 0 0 9, CLUNK (wheel 1 runs up, then down)" },
  { id: "inside", fromBar: 4, toBar: 8, what: "cutaway: 3 1 0 5 (wheel 2 red), 3 7 0 3 (wheel 4 red), scramble" },
  { id: "crack", fromBar: 8, toBar: 12, what: "one wheel a bar rolls until its notch catches; snare roll as the shackle strains" },
  { id: "drop", fromBar: 12, toBar: 16, what: "speed-crack: the shackle springs up, slams shut, the dials spin away and roll back into 3 7 0 5, open again" },
  { id: "drop2", fromBar: 16, toBar: 18, what: "double time: two opens a bar, the dials snap straight onto the code" },
  { id: "lockup", fromBar: 18, toBar: 22, what: "slam shut, 6 4 8 2 CLUNK, cutaway closes, 7 0 1 2 CLUNK, back to frame 0" },
];

// ---------------------------------------------------------------- the wheels: every click is a detent landing
type Kind = "pass" | "stop" | "run" | "step" | "roll" | "scramble";
type Click = { beat: number; frame: number; wheel: number; digit: number; from: number; pos: number; kind: Kind; vel: number };
const clicks: Click[] = [];
const START = [9, 0, 1, 2]; // frame 0 (and the last frame): bar 1 rolls these into 1 2 3 4
const pos = [...START]; // unwrapped, in digits (one digit = 36 degrees)

const shortest = (from: number, to: number) => { const d = (((to - from) % 10) + 10) % 10; return d <= 5 ? d : d - 10; };
function click(beat: number, wheel: number, digit: number, kind: Kind, vel: number) {
  const dl = shortest(mod10(pos[wheel]), digit);
  if (dl === 0) throw new Error(`click at beat ${beat}: wheel ${wheel + 1} is already on ${digit}`);
  clicks.push({ beat, frame: frameOf(beat), wheel, digit, from: pos[wheel], pos: pos[wheel] + dl, kind, vel });
  pos[wheel] += dl;
}
/** A try: wheel w rolls in on beat w (pass a neighbour on the beat, stop on its digit on the off-beat 8th). */
function tryCode(bar: number, code: number[]) {
  for (let w = 0; w < 4; w++) {
    const cur = mod10(pos[w]);
    const d = (((code[w] - cur) % 10) + 10) % 10;
    const dir = d === 0 || d <= 5 ? 1 : -1;
    let pass = mod10(code[w] - dir);
    if (pass === cur) pass = mod10(code[w] + dir); // already next to it: overshoot and come back
    click(bar * 4 + w, w, pass, "pass", 0.7);
    click(bar * 4 + w + 0.5, w, code[w], "stop", 1.0);
  }
}
/** One wheel runs through digits on 8ths from beat 2 of the bar (the answer after a CLUNK). */
function run(bar: number, w: number, digits: number[]) {
  digits.forEach((d, k) => click(bar * 4 + 1 + k * 0.5, w, d, k === digits.length - 1 ? "stop" : "run", k === digits.length - 1 ? 0.9 : 0.75));
}

const clunkBeats: number[] = [];
// bars 1-4: two wrong codes
tryCode(0, [1, 2, 3, 4]);
clunkBeats.push(4); run(1, 0, [2, 3, 4, 5, 6, 7]);
tryCode(2, [9, 0, 0, 9]);
clunkBeats.push(12); run(3, 0, [8, 7, 6, 5, 4, 3]);
// bars 5-8: inside. One notch off, twice
tryCode(4, [3, 1, 0, 5]);
clunkBeats.push(20); run(5, 1, [0, 9, 8, 9, 0, 1]); // the hand tries the red wheel, but never reaches 7
tryCode(6, [3, 7, 0, 3]);
clunkBeats.push(28);
for (let w = 0; w < 4; w++) for (let k = 0; k < 3; k++) click(29 + 0.75 * w + 0.25 * k, w, mod10(pos[w] + 1), k === 2 ? "stop" : "roll", k === 2 ? 0.9 : 0.7); // scramble: 6 0 3 6
// bars 9-12: crack it. Wheels 1-3 roll six digits on 8ths and catch on beat 4; wheel 4 hurries on 16ths, catches on beat 3
const setBeat: number[] = [];
for (let w = 0; w < 4; w++) {
  const b0 = 32 + w * 4;
  const n = w < 3 ? 6 : 8, step = w < 3 ? 0.5 : 0.25;
  for (let k = 0; k < n; k++) click(b0 + k * step, w, mod10(CODE[w] - n + k), "step", 0.7);
  const stop = b0 + n * step;
  click(stop, w, CODE[w], "stop", 1.0);
  setBeat.push(stop);
}
const ROLL = Array.from({ length: 8 }, (_, k) => 46 + k * 0.25); // bar 12 beats 3-4: the shackle strains
// bars 13-18: the speed-crack. Every open, the shackle springs up out of the body (lid open, coins); the slam shuts it and
// spins every dial away; the dials roll back into 3 7 0 5 on 16ths and it springs open again. Bars 17-18 go double time.
const OPENS: [number, number][] = []; // [open beat, shut beat]
const SPIN = [5, 3, 6, 4]; // how far a slam spins each dial
const scramble = (beat: number) => { for (let w = 0; w < 4; w++) click(beat, w, mod10(CODE[w] + SPIN[w]), "scramble", 0.6); };
for (let bar = 12; bar < 16; bar++) {
  const b0 = bar * 4;
  OPENS.push([b0, b0 + 1]);
  scramble(b0 + 1);
  for (let w = 0; w < 4; w++) { // pass a neighbour on the 8th, stop on the next 16th: up into it in even bars, down in odd
    const c = CODE[w];
    click(b0 + 2 + 0.5 * w, w, mod10(bar % 2 === 0 ? c - 1 : c + 1), "pass", 0.75);
    click(b0 + 2.25 + 0.5 * w, w, c, "stop", 1.0);
  }
}
for (let bar = 16; bar < 18; bar++) {
  for (const h of [0, 2]) {
    const o = bar * 4 + h;
    if (bar === 17 && h === 2) { OPENS.push([o, 72]); break; } // the last open stays open until the lock-up slam
    OPENS.push([o, o + 0.5]);
    scramble(o + 0.5);
    for (let w = 0; w < 4; w++) click(o + 1 + 0.25 * w, w, CODE[w], "stop", 1.0);
  }
}
// bars 19-22: slammed shut and scrambled, locked again, rolled back to frame 0
tryCode(18, [6, 4, 8, 2]);
clunkBeats.push(76); run(19, 0, [7, 8, 9, 0, 1, 2]);
tryCode(20, [7, 0, 1, 2]);
clunkBeats.push(84); run(21, 0, [8, 9, 0, 1, 0, 9]);
pos.forEach((p, w) => { if (mod10(p) !== START[w]) throw new Error(`loop: wheel ${w + 1} ends on ${mod10(p)}, starts on ${START[w]}`); });
clicks.sort((a, b) => a.beat - b.beat);

// ---------------------------------------------------------------- states over time
const OPEN_B = 48, SHUT_B = 72; // the first open / the lock-up slam
const CUT_B0 = 16, CUT_B1 = 80; // the cutaway is on from bar 5 to the end of bar 20
const isOpen = (b: number) => OPENS.some(([o, s]) => b >= o && b < s);
const openAt = (b: number) => OPENS.some(([o]) => o === b);
const shutAt = (b: number) => OPENS.some(([, s]) => s === b);
const isCut = (b: number) => b >= CUT_B0 && b < CUT_B1;
/** Digit shown by wheel w at beat b (its last landed click). */
function digitAt(w: number, b: number) {
  let p = START[w];
  for (const c of clicks) if (c.wheel === w && c.beat <= b + 1e-9) p = c.pos;
  return mod10(p);
}
const aligned = (w: number, b: number) => digitAt(w, b) === CODE[w];
const greenAt = (w: number, b: number) => isCut(b) && (isOpen(b) || aligned(w, b));

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number; durationBeats: number;
  wheel?: number; digit?: number; step?: "root" | "oct"; count?: number; tone?: number };
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  events.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}

// kick: every beat but the two under the snare roll. Its picture changes by section.
const kickAction = (b: number) =>
  openAt(b) ? "spring-open" : shutAt(b) ? "slam-shut" : clunkBeats.includes(b) ? "clunk" : b >= 32 && b < 48 ? "regrip" : isOpen(b) ? "knock" : "tug";
for (let b = 0; b < BEATS; b++) {
  if (b === 46 || b === 47) continue;
  ev(b, "shackle", kickAction(b), "kick", 0.3, 1.0);
  ev(b, "shackle", kickAction(b), "sub", 0.3, 1.0);
}
for (const b of clunkBeats) ev(b, "shackle", "blocked", "clunk", 0.25, 1.0);
for (const [, s] of OPENS) ev(s, "shackle", "slam", "clunk", 0.25, s === SHUT_B ? 1.0 : 0.85); // every slam: the shackle hits home
// lead + hats: every click; the turning wheel is the melody. Bass: the sleeve under it (octave up on a stop).
const tuned = clicks.filter((c) => c.kind !== "scramble"); // a slam's spin sounds as the slam (clunk), not as notes
tuned.forEach((c, i) => {
  const next = tuned[i + 1]?.beat ?? BEATS;
  ev(c.beat, `wheel${c.wheel + 1}`, c.kind, "lead", next - c.beat, c.vel, { wheel: c.wheel, digit: c.digit });
  ev(c.beat, `wheel${c.wheel + 1}`, c.kind, "hats", 0.06, c.vel > 0.8 ? 0.9 : 0.5, { wheel: c.wheel, digit: c.digit });
  const drop = isOpen(c.beat);
  // the on-beat click leaves the low end to the kick (an off-beat bass), except in the crack, where every step sounds
  if (Number.isInteger(c.beat) && !(c.beat >= 32 && c.beat < 48)) return;
  const stop = c.kind === "stop" || (drop && Math.abs((c.beat % 1) - 0.5) < 1e-9);
  ev(c.beat, `sleeve${c.wheel + 1}`, stop ? "notch" : "step", "bass", stop ? 0.4 : 0.2, stop ? 1.0 : 0.8, { wheel: c.wheel, step: stop ? "oct" : "root" });
});
for (const b of ROLL) ev(b, "shackle", "strain", "roll", 0.1, 0.45 + 0.07 * (b - 46) * 4);
// the drop: every open, the chest light pulses and coins burst (chord stab + clap); the lock-up slam gets the same stab
const bursts: number[] = OPENS.map(([o]) => o);
for (const o of bursts) {
  ev(o, "chest", o === OPEN_B ? "lid-open" : "burst", "chord", 0.75, 1.0);
  ev(o, "chest", "pulse", "clap", 0.3, 1.0);
}
ev(SHUT_B, "chest", "lid-shut", "chord", 0.75, 1.0);
ev(SHUT_B, "chest", "lid-shut", "clap", 0.3, 1.0);

// set stabs: a green lug holds its wheel's chord tone (one bus per wheel), struck when it turns green, re-struck at
// every chord change while it stays green. Green = in the cutaway and on its digit (or the lock is open).
const lugStrikes: number[][] = [[], [], [], []];
const marks = [...new Set([...clicks.map((c) => c.beat), ...Array.from({ length: BARS + 1 }, (_, k) => k * 4), CUT_B0, CUT_B1, ...OPENS.flat()])].sort((a, b) => a - b);
for (let w = 0; w < 4; w++) {
  let k = 0;
  while (k < marks.length - 1) {
    const b0 = marks[k];
    if (!greenAt(w, b0)) { k++; continue; }
    let j = k + 1;
    while (j < marks.length - 1 && greenAt(w, marks[j]) && marks[j] % 4 !== 0) j++;
    const b1 = marks[j];
    if (b1 - b0 >= 0.25) { ev(b0, `lug${w + 1}`, "green", "set", b1 - b0, 0.85, { wheel: w, tone: w }); lugStrikes[w].push(b0); }
    k = j;
  }
}
// the notch line: a held mid dyad, louder with every green lug; struck per bar, and again when a wheel catches
const greenCount = (b: number) => [0, 1, 2, 3].filter((w) => greenAt(w, b)).length;
// outside the cutaway the same glow lights the code window on the lock's face (dials on their digit)
const lineCount = (b: number) => (isCut(b) ? greenCount(b) : [0, 1, 2, 3].filter((w) => aligned(w, b)).length);
const lineMarks = [...new Set([...Array.from({ length: BARS }, (_, k) => k * 4), ...setBeat])].sort((a, b) => a - b);
const lineSegs: { b0: number; b1: number; n: number }[] = [];
lineMarks.forEach((b0, i) => {
  const b1 = Math.min(lineMarks[i + 1] ?? BEATS, (Math.floor(b0 / 4) + 1) * 4);
  const n = lineCount(b0);
  lineSegs.push({ b0, b1, n });
  ev(b0, isCut(b0) ? "notch-line" : "code-window", "glow", "mid", b1 - b0, 0.55 + 0.1 * n, { count: n });
});

// ---------------------------------------------------------------- per-frame state (the scene draws only this)
const SNAP = 2; // a wheel turns into its next digit over the 2 frames before its click lands
const TUG_CONTACT = 0.42; // shackle lift at which the lugs hit the sleeves
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const kickEvts = events.filter((e) => e.instrument === "kick");
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Camera keys: frame, [distance, tilt, target x, target y, yaw]. */
const DEF = [104, 0.3, 1.0, 4.0, -0.2], CUT = [74, 0.22, 4.5, -4.2, 0.12], CUT_IN = [64, 0.2, 4.5, -7.0, 0.2];
const LID_A = [150, 0.5, 2.0, 13.0, -0.15], LID_B = [150, 0.5, 2.0, 13.0, 0.25], BUILD_END = [66, 0.2, 4.5, -5.0, 0.2];
const camKeys: [number, number[]][] = [
  [0, DEF], [176, DEF], [187, CUT], [264, CUT], [308, CUT_IN], [341, CUT_IN], [352, CUT], [520, BUILD_END],
  [528, BUILD_END], [536, LID_A], [704, LID_A], [715, LID_B], [792, LID_B], [803, CUT], [880, CUT], [902, DEF], [TOTAL_FRAMES, DEF],
];
function camAt(f: number) {
  for (let k = 0; k < camKeys.length - 1; k++) {
    const [f0, a] = camKeys[k], [f1, b] = camKeys[k + 1];
    if (f >= f0 && f <= f1) { const t = f1 === f0 ? 1 : ease((f - f0) / (f1 - f0)); return a.map((v, i) => r3(v + (b[i] - v) * t)); }
  }
  return DEF;
}
/** Pulse that peaks on the event frame: rises over 2 frames before it, falls back after. */
const pulse = (f: number, at: number, fall = 2.5) => { const k = f - at; return k < -2 ? 0 : k <= 0 ? 1 + k / 2 : Math.exp(-k / fall); };

type Frame = {
  d: number[]; active: number; tug: number; jolt: number; open: number; opened: number; lid: number; cut: boolean;
  lugs: string; lugGlow: number[]; set: number; known: number[]; line: number; chest: number; burst: number; red: number; cam: number[];
};
const frames: Frame[] = [];
const clicksOf = [0, 1, 2, 3].map((w) => clicks.filter((c) => c.wheel === w));
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  // wheels: the last landed click, then a turn over SNAP frames into the next (wrapping into the first at the loop)
  const d = clicksOf.map((cs, w) => {
    let last = -1;
    for (let i = 0; i < cs.length; i++) if (cs[i].frame <= f) last = i;
    const nx = last + 1 < cs.length ? cs[last + 1] : { ...cs[0], frame: cs[0].frame + TOTAL_FRAMES };
    const base = last < 0 ? START[w] : cs[last].pos;
    const t = clamp01((f - (nx.frame - SNAP)) / SNAP);
    return r3(base + (nx.pos - nx.from) * ease(t));
  });
  let active = -1;
  for (const c of clicks) if (c.frame <= f + SNAP) active = c.wheel;
  if (active < 0) active = clicks[clicks.length - 1].wheel;

  // the shackle: each beat it is pulled up until the lugs hit the sleeves (the kick), then sags back
  let tug = 0, jolt = 0;
  for (const k of kickEvts) {
    if (Math.abs(k.frame - f) > 14) continue;
    const p = pulse(f, k.frame);
    if (k.action === "tug" || k.action === "clunk") tug = Math.max(tug, TUG_CONTACT * p);
    if (k.action === "clunk") jolt = Math.max(jolt, p);
  }
  if (b >= 32 && b < 48) { // crack: tension held, re-gripped on every beat; under the roll it strains at contact and shakes
    let g = 0;
    for (const k of kickEvts) if (k.action === "regrip" && Math.abs(k.frame - f) <= 14) g = Math.max(g, pulse(f, k.frame, 4));
    tug = 0.22 + (TUG_CONTACT - 0.22) * g;
    if (b >= 46) { tug = TUG_CONTACT; for (const r of ROLL) jolt = Math.max(jolt, 0.5 * pulse(f, frameOf(r), 1.2)); }
  }
  // open: the shackle springs up out of the body (lugs up through the notches) and is slammed back down to land on the shut frame
  let open = 0;
  for (const [o, sb] of OPENS) {
    const fo = frameOf(o), fs = frameOf(sb);
    if (f >= fo && f < fs) open = r3(Math.min(1 - (1 - clamp01((f - fo + 1) / 3)) ** 2, ease(clamp01((fs - f) / 3))));
  }
  const opened = OPENS.filter(([o]) => frameOf(o) <= f && o < SHUT_B).length;
  const fo = frameOf(OPEN_B), fs = frameOf(SHUT_B);
  const lid = f >= fo && f < fs ? r3(1 - (1 - clamp01((f - fo) / 6)) ** 2) : f >= fs - 5 && f < fs ? r3(1 - clamp01((f - (fs - 5)) / 5) ** 2) : 0;
  const cut = isCut(b);
  const clunkF = clunkBeats.map(frameOf).filter((cf) => f >= cf && f - cf < 9);
  const red = clunkF.length ? 1 - (f - clunkF[0]) / 9 : 0;
  const tugRed = kickEvts.some((k) => (k.action === "tug") && f >= k.frame && f - k.frame < 4 && (b < 32 || b >= SHUT_B));
  const lugs = [0, 1, 2, 3].map((w) => {
    if (!cut) return "o";
    if (greenAt(w, b)) return "g";
    return red > 0 || tugRed ? "r" : "o";
  }).join("");
  const lugGlow = lugStrikes.map((ss) => { let g = 0; for (const s of ss) { const k = f - frameOf(s); if (k >= 0 && k < 12) g = Math.max(g, Math.exp(-k / 3)); } return r3(g); });
  const set = isOpen(b) ? 4 : [0, 1, 2, 3].filter((w) => aligned(w, b)).length;
  const known = [0, 1, 2, 3].map((w) => (b >= setBeat[w] && b < SHUT_B ? 1 : 0));
  const seg = lineSegs.find((s) => b >= s.b0 && b < s.b1);
  let chest = 0, burst = -1;
  for (const e of events) if ((e.instrument === "clap" || e.instrument === "chord") && e.entityId === "chest" && f >= e.frame && f - e.frame < 16) chest = Math.max(chest, Math.exp(-(f - e.frame) / 4));
  for (const bb of bursts) if (frameOf(bb) <= f) burst = frameOf(bb);
  frames.push({ d, active, tug: r3(tug), jolt: r3(jolt), open, opened: f < fs ? opened : 0, lid, cut, lugs, lugGlow, set, known, line: seg ? seg.n : -1,
    chest: r3(chest), burst: burst >= 0 && f - burst < 40 ? burst : -1, red: r3(red), cam: camAt(f) });
}

// ---------------------------------------------------------------- checks
const pitchedOk = events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat));
if (!pitchedOk) throw new Error("event out of range or frame mismatch");
for (const b of clunkBeats) if ([0, 1, 2, 3].every((w) => aligned(w, b))) throw new Error(`CLUNK at ${b} but every wheel is on its digit`);
for (const [w, b] of setBeat.entries()) if (!aligned(w, b)) throw new Error(`wheel ${w + 1} not set at ${b}`);
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));

mkdirSync("public/combo-lock", { recursive: true });
writeFileSync("public/combo-lock/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 5,
  code: CODE, start: START, chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, tugContact: TUG_CONTACT,
  clunks: clunkBeats.map(frameOf), bursts: bursts.map(frameOf), setBeats: setBeat, frames, events,
}));

for (const s of sections) console.log(`${s.id.padEnd(6)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(14)} | ${s.what}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + ["kick", "sub", "lead", "hats", "bass", "set", "mid", "chord", "clap", "clunk", "roll"].map((i) => `${i} ${count(i)}`).join(", "));
console.log(`clunks at bars ${clunkBeats.map((b) => b / 4 + 1).join(" ")}: green ${clunkBeats.map((b) => [0, 1, 2, 3].filter((w) => aligned(w, b)).length).join(" ")} of 4`);
