// What's Inside a Suitcase Lock? A suitcase's built-in 4-dial lock, tried, taken apart, opened. Plan:
// docs/plans/luggage-lock.md.
//
// Clock: 138.46 BPM (1800/13) at 30 fps = 13 frames a beat. 20 bars = 80 beats = 1040 frames = 34.67 s.
// Beat is the time authority: every event has an exact beat; its frame is the nearest one (a 16th is 3.25 frames, so
// a 16th is drawn at most a quarter frame off). Staged mechanics (entertainment rules): the wheels click on the grid,
// each click lands (detent) on its event frame; the button press lands on the beat.
//
// The lock: 4 wheels on one axle, each with a sleeve with ONE notch. Over the sleeves a bar with 4 teeth and two hooks
// holding the zip pulls' tabs; the release button pushes the bar down. The bar drops (and the hooks let go) only when
// every notch faces up, i.e. every wheel shows its code digit. Code 2 4 5 8.
import { mkdirSync, writeFileSync } from "node:fs";

export const FPS = 30;
export const BPM = 1800 / 13;
export const FPB = 13;
export const BARS = 20;
const BEATS = BARS * 4;
export const TOTAL_FRAMES = BEATS * FPB; // 1040
export const CODE = [2, 4, 5, 8];
const START = [8, 3, 6, 7]; // frame 0 (and the last frame): bar 1 rolls these into 1 2 3 4
const frameOf = (beat: number) => Math.round(beat * FPB);
const mod10 = (x: number) => ((Math.round(x) % 10) + 10) % 10;

// F Phrygian (F Gb Ab Bb C Db Eb). One chord a bar; the bar-20 Gb falls onto bar 1's Fm (the loop).
const CHORD_OF_BAR = ["Fm", "Gb", "Fm", "Db", "Fm", "Gb", "Db", "Ebm", "Fm", "Gb", "Db", "Ebm", "Db", "Ebm", "Fm", "Gb", "Db", "Ebm", "Fm", "Gb"];
const CHORDS: Record<string, { root: number; tones: number[] }> = {
  Fm: { root: 5, tones: [5, 8, 0] }, Gb: { root: 6, tones: [6, 10, 1] }, Db: { root: 1, tones: [1, 5, 8] }, Ebm: { root: 3, tones: [3, 6, 10] },
};
const sections = [
  { id: "hook", fromBar: 0, toBar: 2, what: "wide on BELT 4, push in: 1234 CLUNK, 4321 CLUNK (call: the wheels rolling; answer: the blocked button)" },
  { id: "apart", fromBar: 2, toBar: 6, what: "4 screws spin out, the face plate drops away, the parts float apart; each wheel spins to show its notch; it all snaps back as a cutaway" },
  { id: "rule", fromBar: 6, toBar: 8, what: "one wheel turns slowly until its notch faces up (green tooth); the button: one green is not enough, CLUNK, the bar bounces on its spring" },
  { id: "codes", fromBar: 8, toBar: 12, what: "everyone's codes: 1111 (0/4) 2222 (1/4) 5555 (1/4) 2468 (3/4), each a CLUNK" },
  { id: "build", fromBar: 12, toBar: 14, what: "wheel 3 alone: up to 9 the wrong way, back down to 6, the thumb trembles on the button (snare roll)" },
  { id: "drop", fromBar: 14, toBar: 18, what: "the last click: 5, all green; the bar drops, the pulls spring out, the zip runs round, the lid bursts, the clothes land" },
  { id: "turn", fromBar: 18, toBar: 20, what: "the clothes fly back in, the lid slams, the zip runs back, the tabs click in, the wheels scramble; back to the wide shot" },
];

// ---------------------------------------------------------------- the wheels: every click is a detent landing
type Kind = "roll" | "stop" | "slow" | "scramble";
type Click = { beat: number; frame: number; wheel: number; digit: number; pos: number; kind: Kind };
const clicks: Click[] = [];
const pos = [...START]; // unwrapped, in digits
function step(beat: number, w: number, dir: number, kind: Kind) {
  pos[w] += dir;
  clicks.push({ beat, frame: frameOf(beat), wheel: w, digit: mod10(pos[w]), pos: pos[w], kind });
}
const shortest = (from: number, to: number) => { const d = (((to - from) % 10) + 10) % 10; return d <= 5 ? d : d - 10; };
/** Wheel w makes n clicks on 16ths from `beat` and ends on `digit`: straight if |d| = n, else overshoot and come back. */
function roll(beat: number, w: number, digit: number, n: number, kind: Kind = "roll") {
  const d = shortest(mod10(pos[w]), digit);
  if (Math.abs(d) > n || (n - Math.abs(d)) % 2) throw new Error(`wheel ${w + 1}: ${mod10(pos[w])} -> ${digit} in ${n} clicks`);
  const dir = d === 0 ? 1 : Math.sign(d);
  const out = (n + Math.abs(d)) / 2; // clicks forward, then back
  for (let k = 0; k < n; k++) step(beat + k * 0.25, w, k < out ? dir : -dir, k === n - 1 ? "stop" : kind);
}
/** A try: the four wheels roll in turn on 16ths through beats 1-3 (3 clicks each), the button is pushed on beat 4. */
const presses: { beat: number; ok: boolean }[] = [];
const tries: { bar: number; code: number[] }[] = [];
function tryCode(bar: number, code: number[]) {
  for (let w = 0; w < 4; w++) roll(bar * 4 + w * 0.75, w, code[w], 3);
  presses.push({ beat: bar * 4 + 3, ok: false });
  tries.push({ bar, code });
}
const digitAt = (w: number, b: number) => { let p = START[w]; for (const c of clicks) if (c.wheel === w && c.beat <= b + 1e-9) p = c.pos; return mod10(p); };
const aligned = (w: number, b: number) => digitAt(w, b) === CODE[w];

tryCode(0, [1, 2, 3, 4]);
tryCode(1, [4, 3, 2, 1]);
// bar 5 (exploded): each wheel spins in its own beat, showing its notch go round
roll(16, 0, 5, 3); roll(17, 1, 0, 3); roll(18, 2, 8, 4); roll(19, 3, 4, 3);
// bar 7 (the rule): wheel 1 turns one click a beat; its notch comes up on beat 3
for (const [k, d] of [[0, -1], [1, -1], [2, -1]]) step(24 + k, 0, d, k === 2 ? "stop" : "slow");
presses.push({ beat: 28, ok: false }); // bar 8: one green is not enough
tryCode(8, [1, 1, 1, 1]);
tryCode(9, [2, 2, 2, 2]);
tryCode(10, [5, 5, 5, 5]);
tryCode(11, [2, 4, 6, 8]);
// bars 13-14: wheel 3 alone, the wrong way up to 9, back down to 6; the last click (5) is the drop's downbeat
for (const [b, d, k] of [[48, 1, "slow"], [49, 1, "slow"], [50, 1, "stop"], [52, -1, "roll"], [52.5, -1, "roll"], [53, -1, "stop"]] as [number, number, Kind][]) step(b, 2, d, k);
step(56, 2, -1, "stop");
const OPEN_B = 56;
presses.push({ beat: OPEN_B, ok: true });
// bar 20: a thumb sweeps all four wheels at once on 16ths, back to the first frame's digits
const back = [0, 1, 2, 3].map((w) => shortest(mod10(pos[w]), START[w]));
for (let k = 0; k < 4; k++) for (let w = 0; w < 4; w++) if (k < Math.abs(back[w])) step(79 + k * 0.25, w, Math.sign(back[w]), "scramble");
clicks.sort((a, b) => a.beat - b.beat || a.wheel - b.wheel);
for (let w = 0; w < 4; w++) if (mod10(pos[w]) !== START[w]) throw new Error(`wheel ${w + 1} does not return to ${START[w]}`);
for (const p of presses) if (p.ok !== [0, 1, 2, 3].every((w) => aligned(w, p.beat))) throw new Error(`press at ${p.beat}: ok=${p.ok} but code says otherwise`);

// ---------------------------------------------------------------- staged timings
const SCREWS = [8, 9, 10, 11]; // a screw spins out on each beat of bar 3
const PLATE_OFF = 12; // the face plate drops away
const EXPLODE = [12.5, 13, 13.5, 14, 14.5, 15, 15.5]; // 8ths: the parts float apart a step at a time
const SNAP = [20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5]; // 8ths: the parts snap back together (no face plate)
const BOUNCE = [29, 29.5, 30, 30.5, 31, 31.5]; // the bar bouncing on its spring after the bar-8 CLUNK
const TREMBLE = Array.from({ length: 8 }, (_, k) => 54 + k * 0.25); // the thumb on the button (snare roll)
const SWING = [56.5, 57, 57.5, 58, 58.5, 59, 59.5]; // the sprung pulls swinging on 8ths
const ZIP_OPEN = Array.from({ length: 16 }, (_, k) => 60 + k * 0.25); // the zip runs round on 16ths
const LID_OPEN = 64, LID_SHUT = 74;
const N_CLOTHES = 12;
const POP = Array.from({ length: N_CLOTHES }, (_, k) => 65 + k * 0.25); // clothes pop out on 16ths
const LAND = Array.from({ length: 8 }, (_, k) => 68 + k * 0.5); // ... and land on 8ths (items k and k+8 land together)
const SUCK = Array.from({ length: 8 }, (_, k) => 72 + k * 0.25); // the clothes fly back in on 16ths
const ZIP_BACK = Array.from({ length: 12 }, (_, k) => 75 + k * 0.25); // the zip runs back
const TABS_IN = 78;
const landOf = (i: number) => LAND[i % 8];
const suckOf = (i: number) => SUCK[i % 8];

// ---------------------------------------------------------------- events (common shape; the composer reads only these)
type MusicEvent = { id: string; beat: number; frame: number; entityId: string; action: string; instrument: string; velocity: number; durationBeats: number; tone?: number; wheel?: number };
const events: MusicEvent[] = [];
const counters: Record<string, number> = {};
function ev(beat: number, entityId: string, action: string, instrument: string, durationBeats: number, velocity: number, extra: Partial<MusicEvent> = {}) {
  const n = (counters[entityId + instrument] = (counters[entityId + instrument] ?? 0) + 1);
  events.push({ id: `${entityId}-${instrument}-${n}`, beat, frame: frameOf(beat), entityId, action, instrument, velocity, durationBeats, ...extra });
}
const KICK_OFF = [54, 55]; // the snare roll stands alone
// kick + sub: the amber beacon over the carousel flashes on every beat
for (let b = 0; b < BEATS; b++) if (!KICK_OFF.includes(b)) { ev(b, "beacon", "flash", "kick", 0.3, 1.0); ev(b, "beacon", "flash", "sub", 0.45, 0.9); }
// bass: the LED strip on the belt edge chasing on the 16ths between the beats; half-time (the "and" only) in the rule
const halfTime = (b: number) => b >= 24 && b < 32;
for (let b = 0; b < BEATS; b++) {
  if (KICK_OFF.includes(b)) continue;
  for (const s of halfTime(b) ? [0.5] : [0.25, 0.5, 0.75]) ev(b + s, "led", "chase", "bass", 0.2, s === 0.5 ? 0.95 : 0.8, { tone: s === 0.5 ? 1 : 0 });
}
// hats: the code marker over the window blinks on the off-beat 8ths (16ths in the drop)
const drop = (b: number) => b >= OPEN_B && b < 72;
for (let b = 0; b < BEATS; b++) {
  if (KICK_OFF.includes(b)) continue;
  ev(b + 0.5, "marker", "blink", "hats", 0.06, 0.85);
  if (drop(b)) { ev(b + 0.25, "marker", "blink", "hats", 0.05, 0.4); ev(b + 0.75, "marker", "blink", "hats", 0.05, 0.4); }
}
// lead: every wheel click (digit d plays chord tone d % 6), except the bar-20 sweep, which is one note per 16th
for (const c of clicks) {
  if (c.kind === "scramble") continue;
  ev(c.beat, `wheel${c.wheel + 1}`, c.kind, "lead", c.kind === "slow" || (c.kind === "stop" && c.beat >= 24 && c.beat < 54) ? 0.9 : 0.22,
    c.kind === "stop" ? 1.0 : 0.78, { tone: c.digit % 6, wheel: c.wheel });
}
[4, 3, 2, 1].forEach((t, k) => ev(79 + k * 0.25, "wheels", "sweep", "lead", 0.22, 0.8, { tone: t }));
// the teardown: a screw pops on each beat (stab), spinning out on 16ths (lead); the plate drops (held stab); the
// parts float apart on 8ths (lead, climbing) and snap back on 8ths (lead, falling)
SCREWS.forEach((b, k) => {
  ev(b, `screw${k + 1}`, "pop", "pops", 0.3, 1.0, { tone: [3, 4, 5, 4][k] });
  [0.25, 0.5, 0.75].forEach((s, j) => ev(b + s, `screw${k + 1}`, "spin", "lead", 0.2, 0.7, { tone: k + j }));
});
ev(PLATE_OFF, "plate", "drop", "pops", 1.4, 1.0, { tone: 3 });
EXPLODE.forEach((b, k) => ev(b, "parts", "apart", "lead", 0.42, 0.9, { tone: [1, 3, 2, 4, 3, 5, 4][k] }));
SNAP.forEach((b, k) => ev(b, "parts", "snap", "lead", 0.42, 0.9, { tone: [5, 4, 3, 4, 2, 3, 1, 0][k] }));
ev(20, "parts", "snap", "pops", 0.3, 0.9, { tone: 3 });
// blocked presses: CLUNK (root + octave choked, with a clap); the bar bouncing on its spring after bar 8's
for (const p of presses.filter((q) => !q.ok)) { ev(p.beat, "button", "blocked", "clunk", 0.22, p.beat >= 32 ? 0.8 + 0.05 * (p.beat - 35) / 4 : 0.85); ev(p.beat, "button", "blocked", "clap", 0.3, 0.8); }
BOUNCE.forEach((b, k) => ev(b, "bar", "bounce", "lead", 0.4, 0.9 - 0.08 * k, { tone: [5, 4, 3, 2, 1, 0][k] }));
// a tooth turning green: a ding on the chord's 5th (high)
const dings: number[] = [];
for (const c of clicks) if (c.digit === CODE[c.wheel] && c.beat >= 24 && c.beat < 72 && c.kind !== "roll") { ev(c.beat, `tooth${c.wheel + 1}`, "green", "ding", 0.6, 0.9, { tone: 2 }); dings.push(c.beat); }
for (const b of TREMBLE) ev(b, "button", "tremble", "roll", 0.1, 0.45 + 0.07 * (b - 54) * 4);
// the drop: the pulls spring out (chord + clap), swing on 8ths (lead), the zip runs on 16ths (lead, up and back)
ev(OPEN_B, "pulls", "spring-out", "chord", 0.9, 1.0); ev(OPEN_B, "pulls", "spring-out", "clap", 0.3, 1.0);
SWING.forEach((b, k) => ev(b, "pulls", "swing", "lead", 0.3, 0.9, { tone: [0, 2, 4, 3, 5, 4, 3][k] }));
ZIP_OPEN.forEach((b, k) => ev(b, "zip", "open", "lead", 0.2, k % 4 === 0 ? 1.0 : 0.8, { tone: [0, 1, 2, 3, 4, 5, 4, 5, 3, 4, 2, 3, 1, 2, 0, 2][k] }));
ev(LID_OPEN, "lid", "burst", "chord", 0.9, 1.0); ev(LID_OPEN, "lid", "burst", "clap", 0.3, 1.0);
POP.forEach((b, k) => ev(b, `cloth${k + 1}`, "pop", "lead", 0.2, 0.95, { tone: [0, 2, 4, 1, 3, 5, 2, 4, 5, 3, 5, 5][k] }));
LAND.forEach((b, k) => ev(b, "clothes", "land", "lead", 0.42, 0.9, { tone: [5, 3, 4, 2, 3, 1, 2, 0][k] }));
ev(68, "lid", "stop", "chord", 0.6, 0.85);
SUCK.forEach((b, k) => ev(b, "clothes", "back", "lead", 0.2, 0.85, { tone: [0, 1, 2, 3, 4, 5, 4, 5][k] }));
ev(LID_SHUT, "lid", "slam", "chord", 0.6, 1.0); ev(LID_SHUT, "lid", "slam", "clap", 0.3, 1.0);
ZIP_BACK.forEach((b, k) => ev(b, "zip", "close", "lead", 0.2, 0.8, { tone: [5, 4, 3, 4, 3, 2, 3, 2, 1, 2, 1, 0][k] }));
ev(TABS_IN, "tabs", "click-in", "pops", 0.3, 1.0, { tone: 3 });
// mids: the BELT 4 sign glows with the chord (held, from the teardown); in the drop it flashes on the off-beats
for (let bar = 2; bar < BARS; bar++) {
  const b0 = bar * 4;
  if (bar >= 14 && bar < 18) for (let k = 0; k < 4; k++) ev(b0 + k + 0.5, "sign", "flash", "mid", 0.3, 0.8);
  else ev(b0, "sign", "glow", "mid", 4, 0.35);
}

// ---------------------------------------------------------------- states over time
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => 1 - (1 - clamp01(x)) ** 3;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
/** Stepped progress: n steps landing on the given beats, each eased over `tw` frames. */
function stepped(f: number, beats: number[], tw = 3) {
  let v = 0;
  for (const b of beats) { const fb = frameOf(b); if (f >= fb) v += ease((f - fb + 1) / tw); }
  return v / beats.length;
}
const CUT_B0 = 20, CUT_B1 = LID_SHUT; // the cutaway (face plate gone) from the snap-back to the lid slam
const camKeys: [number, string][] = [[0, "wide"], [7, "lock"], [12, "lock"], [16, "apart"], [20, "apart"], [24, "mech"], [56, "mech"], [60, "case"], [76, "case"], [80, "wide"]];
function camAt(b: number): { a: string; b: string; t: number } {
  for (let k = 0; k < camKeys.length - 1; k++) {
    const [b0, s0] = camKeys[k], [b1, s1] = camKeys[k + 1];
    if (b >= b0 && b < b1) { const x = (b - b0) / (b1 - b0); return { a: s0, b: s1, t: r3(x * x * (3 - 2 * x)) }; }
  }
  return { a: "wide", b: "wide", t: 0 };
}

type Frame = Record<string, unknown>;
const frames: Frame[] = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const b = f / FPB;
  // digits: the last landed click, eased in over 2 frames from the previous digit (a detent snap)
  const digits = [0, 1, 2, 3].map((w) => {
    let p = START[w], prev = START[w], fc = -99;
    for (const c of clicks) if (c.wheel === w && c.frame <= f) { prev = p; p = c.pos; fc = c.frame; }
    const t = clamp01((f - fc + 1) / 2);
    return r3(prev + (p - prev) * t);
  });
  const teeth = [0, 1, 2, 3].map((w) => (digitAt(w, b) === CODE[w] ? "g" : "r")).join("");
  // the button: pushed on its beat (2 frames down), held, released over the next beat; blocked = shallow
  let press = 0, blocked = 0;
  for (const p of presses) {
    const fp = frameOf(p.beat);
    if (p.ok) { if (f >= fp && b < LID_SHUT) press = 1; continue; }
    if (f >= fp - 1 && f < fp + FPB) { press = Math.max(press, f < fp ? 0.5 : 1 - clamp01((f - fp - 3) / 8)); blocked = f >= fp && f < fp + 8 ? 1 - (f - fp) / 8 : 0; }
  }
  // bar 8: the bar bouncing on its spring after the CLUNK
  let bounce = 0;
  if (b >= 28 && b < 32) { const t = b - 29; if (t >= -0.5) bounce = Math.exp(-Math.max(0, t) * 0.9) * Math.abs(Math.cos(Math.PI * Math.max(0, t) * 2)) * 0.25; }
  // the thumb trembling on the button in the build
  const tremble = b >= 54 && b < 56 ? r3(0.08 * ((Math.round(b * 4) % 2) ? 1 : -1)) : 0;
  const screws = SCREWS.map((sb) => (b >= CUT_B1 ? 0 : r3(ease((f - frameOf(sb)) / 10)))); // back in with the face plate at the slam
  const explode = b < 20 ? stepped(f, EXPLODE) : 1 - stepped(f, SNAP);
  const plateOff = b >= PLATE_OFF && b < CUT_B1 ? r3(ease((f - frameOf(PLATE_OFF)) / 8)) : 0;
  // the face plate leaves the frame as the parts snap back (the cutaway), and flies back on at the lid slam
  const gone = b >= CUT_B0 && b < CUT_B1 ? r3(ease((f - frameOf(CUT_B0)) / 8)) : b >= CUT_B1 ? r3(Math.max(0, 1 - ease((f - frameOf(CUT_B1) + 1) / 3))) : 0;
  const cut = b >= CUT_B0 && b < CUT_B1 ? 1 : 0;
  const spread = b >= 16 && b < CUT_B1 ? 1 : b >= PLATE_OFF && b < 16 ? r3(stepped(f, EXPLODE)) : 0;
  const zip = b < 72 ? r3(stepped(f, ZIP_OPEN, 3)) : r3(1 - stepped(f, ZIP_BACK, 3));
  const out = b >= OPEN_B && b < TABS_IN ? r3(ease((f - frameOf(OPEN_B) + 1) / 4)) : b >= TABS_IN ? r3(Math.max(0, 1 - ease((f - frameOf(TABS_IN) + 1) / 2))) : 0;
  const swing = b >= OPEN_B && b < 60 ? r3(Math.sin(Math.PI * 2 * (b - OPEN_B)) * Math.exp(-(b - OPEN_B) * 0.6)) : 0;
  // the lid bursts open on its beat; it swings shut over the last 4 frames before the slam (the slam is the contact)
  const fShut = frameOf(LID_SHUT);
  const lid = b >= LID_OPEN && f < fShut ? r3(Math.min(ease((f - frameOf(LID_OPEN) + 1) / 5), f >= fShut - 4 ? (fShut - f) / 4 : 1)) : 0;
  const lidShake = b >= LID_SHUT && b < LID_SHUT + 1 ? r3(Math.exp(-(b - LID_SHUT) * 6)) : 0;
  // the clothes: 0 inside, then the arc out (pop -> land), then lying on the floor, then flying back in
  const clothes = Array.from({ length: N_CLOTHES }, (_, i) => {
    const fp = frameOf(POP[i]), fl = frameOf(landOf(i)), fs = frameOf(suckOf(i));
    if (f < fp || f >= fs + 5) return 0;
    if (f < fl) return r3(1 + (f - fp) / (fl - fp)); // 1..2 flying out
    if (f < fs) return 2; // landed
    return r3(3 + (f - fs) / 5); // 3..4 flying back in
  });
  // light pulses: beacon (kick), LED strip (bass), the code marker (hats), the sign (mids)
  const pulse = (inst: string, tau: number) => {
    let v = 0;
    for (const e of events) if (e.instrument === inst && e.frame <= f && f - e.frame < 4 * tau) v = Math.max(v, Math.exp(-(f - e.frame) / tau) * e.velocity);
    return r3(v);
  };
  const lastTry = [...tries].reverse().find((t) => frameOf(t.bar * 4 + 3) <= f);
  const triedN = tries.filter((t) => frameOf(t.bar * 4 + 3) <= f).length;
  const greens = [0, 1, 2, 3].filter((w) => digitAt(w, b) === CODE[w]).length;
  const flash = presses.filter((p) => !p.ok).map((p) => frameOf(p.beat)).filter((fp) => f >= fp && f - fp < 10);
  const red = flash.length ? r3(1 - (f - flash[0]) / 10) : 0;
  const ding = dings.map(frameOf).filter((fd) => f >= fd && f - fd < 10);
  frames.push({
    digits, teeth, press: r3(press), gone, blocked: r3(blocked), bounce: r3(bounce), tremble, screws, explode: r3(explode), plateOff, cut, spread,
    zip, out, swing, lid, lidShake, clothes, red, ding: ding.length ? r3(1 - (f - ding[0]) / 10) : 0,
    beacon: pulse("kick", 3), led: pulse("bass", 1.5), marker: pulse("hats", 1.5), sign: pulse("mid", 6),
    cam: camAt(b), lastTry: lastTry ? lastTry.code.join("") : "", tried: triedN, greens, open: b >= OPEN_B && b < TABS_IN ? 1 : 0,
  });
}

// ---------------------------------------------------------------- checks + output
if (!events.every((e) => e.beat >= 0 && e.beat < BEATS && e.frame === frameOf(e.beat))) throw new Error("event out of range or frame mismatch");
events.sort((a, b) => a.beat - b.beat || a.instrument.localeCompare(b.instrument));
mkdirSync("public/luggage-lock", { recursive: true });
writeFileSync("public/luggage-lock/timeline.json", JSON.stringify({
  version: 1, fps: FPS, bpm: BPM, beatsPerBar: 4, framesPerBeat: FPB, bars: BARS, totalFrames: TOTAL_FRAMES, seed: 17,
  code: CODE, start: START, chords: CHORDS, chordOfBar: CHORD_OF_BAR, sections, nClothes: N_CLOTHES, frames, events,
}));
for (const s of sections) console.log(`${s.id.padEnd(6)} bars ${s.fromBar + 1}-${s.toBar}: ${CHORD_OF_BAR.slice(s.fromBar, s.toBar).join(" ").padEnd(24)} | ${s.what}`);
const count = (i: string) => events.filter((e) => e.instrument === i).length;
console.log(`events ${events.length}: ` + [...new Set(events.map((e) => e.instrument))].map((i) => `${i} ${count(i)}`).join(", "));
console.log("tries: " + tries.map((t) => `${t.code.join("")} (${[0, 1, 2, 3].filter((w) => t.code[w] === CODE[w]).length}/4)`).join(" "));
