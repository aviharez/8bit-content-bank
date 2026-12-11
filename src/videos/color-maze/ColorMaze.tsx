import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { BALL_COLORS, buildScene, FLOOD_H, MazeScene, Name, NAMES, N_SPARKS, TRAIL } from "./scene";
import timeline from "../../../public/color-maze/timeline.json";

// Color Maze Race (look/motion sketch). Four balls bounce through a maze at constant speed; every contact comes from
// sims/color-maze.ts (exact billiard physics, contact times snapped to the 16th grid). Low-res 360x640 shown at 3x;
// everything is a pure function of the frame.
const W = 360, H = 640, SCALE = 3, M = 28;
type Contact = { tick: number; kind: string; ball: Name; with?: Name; x: number; y: number; tile?: number[]; left?: number };
type World = { tick: number; kind: string; tiles?: number[][] };
const T = timeline as unknown as { framesPerBeat: number; ticksPerBeat: number; map: string[]; ballR: number;
  start: Record<Name, { x: number; y: number }>; contacts: Contact[]; world: World[]; dist: number[][] };
const FPT = T.framesPerBeat / T.ticksPerBeat; // frames per 16th
const LEAD = 25.5; // ticks in the start room before the gate opens: the winner crosses on the downbeat of bar 25 (the drop)
export const DURATION = 32 * 4 * T.framesPerBeat; // 32 bars of music; no loop in this series, it ends on the results
const tickAt = (f: number) => f / FPT - LEAD;
const LAST_HOME = Math.max(...T.contacts.filter((c) => c.kind === "finish").map((c) => c.tick));
const FLOODS = T.world.filter((w) => w.kind === "flood");
const RESULTS = LAST_HOME + 6; // the results card
/** finishers park on the checkered pad in place order (1st top-left) */
const SLOTS = [[1.5, 23.5], [2.5, 23.5], [1.5, 24.5], [2.5, 24.5]];
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const EV = Object.fromEntries(NAMES.map((n) => [n, T.contacts.filter((c) => c.ball === n)])) as Record<Name, Contact[]>;
const HOME = Object.fromEntries(NAMES.map((n) => [n, EV[n].find((c) => c.kind === "finish")?.tick ?? Infinity])) as Record<Name, number>;
const ORDER = [...NAMES].sort((a, b) => HOME[a] - HOME[b]);
const HITS = 4;
/** the brick walls (one per row), their centre tile column, hits taken by tick t and the tick they break */
const WALLS = [...new Set(T.map.flatMap((row, r) => (row.includes("B") ? [r] : [])))].map((r) => {
  const cols = [...T.map[r]].flatMap((ch, c) => (ch === "B" ? [c] : []));
  const brk = T.world.find((w) => w.kind === "brick-break" && w.tiles?.[0]?.[0] === r);
  return { r, cx: (cols[0] + cols[cols.length - 1] + 1) / 2, brk: brk?.tick ?? Infinity,
    hits: T.contacts.filter((e) => (e.kind === "brick" || e.kind === "brick-break") && e.tile?.[0] === r) };
});
const taken = (w: (typeof WALLS)[number], t: number) => w.hits.filter((e) => e.tick <= t).length;
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function pos(n: Name, t: number): { x: number; y: number } {
  let prev = { tick: 0, ...T.start[n] };
  for (const e of EV[n]) {
    if (e.tick >= t) {
      const k = e.tick === prev.tick ? 1 : Math.max(0, (t - prev.tick) / (e.tick - prev.tick));
      return { x: prev.x + (e.x - prev.x) * k, y: prev.y + (e.y - prev.y) * k };
    }
    prev = e;
    if (e.kind === "finish") return { x: e.x, y: e.y };
  }
  return { x: prev.x, y: prev.y };
}
/** distance left to the finish, in tiles (BFS distance of the tile, refined by the position inside it) */
function left(n: Name, t: number): number {
  if (t >= HOME[n]) return -1000 + HOME[n];
  const p = pos(n, t), r = Math.floor(p.y), c = Math.floor(p.x);
  const d = T.dist[r]?.[c] ?? 99;
  let best = d;
  for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const dn = T.dist[r + dr]?.[c + dc];
    if (dn !== undefined && dn >= 0 && dn < d) { const fr = dc ? (dc > 0 ? p.x - c : c + 1 - p.x) : (dr > 0 ? p.y - r : r + 1 - p.y); best = Math.min(best, d - fr); }
  }
  return best;
}
const standings = (t: number) => [...NAMES].sort((a, b) => left(a, t) - left(b, t));

let S: MazeScene | null = null;
function render3D(f: number) {
  S ??= buildScene(W, H, T.map);
  const t = tickAt(f);
  // gate: slides down into the floor over half a beat once it opens
  S.gates.forEach((g) => (g.position.y = 0.35 - Math.min(1, Math.max(0, t / 2)) * 0.7));
  // flood blocks rise when their tile floods
  S.flood.forEach((m) => (m.visible = false));
  for (const [i, w] of FLOODS.entries()) {
    if (w.tick > t) continue;
    void i;
    const k = Math.min(1, (t - w.tick) / 1.2);
    for (const [r, c] of w.tiles ?? []) { const m = S.flood.get(`${r},${c}`)!; m.visible = true; m.scale.y = Math.max(0.05, k); m.position.y = (FLOOD_H * k) / 2; }
  }
  const flood = T.world.filter((w) => w.kind === "flood" && w.tick <= t).pop();
  S.floodMat.emissiveIntensity = 0.3 + (flood ? 0.6 * Math.exp(-(t - flood.tick) / 1.2) : 0);
  // bricks: shake on each hit, fly apart on the break
  const bits: { x: number; y: number; z: number; c: string; s: number }[] = [];
  S.bricks.forEach((b, key) => {
    const [r, c] = key.split(",").map(Number);
    const brk = T.world.find((w) => w.kind === "brick-break" && w.tiles?.some(([rr, cc]) => rr === r && cc === c));
    const hit = T.contacts.filter((e) => e.kind === "brick" && e.tick <= t && e.tile?.[0] === r).pop();
    b.group.visible = !brk || t < brk.tick;
    const a = hit ? t - hit.tick : 9;
    b.group.position.x = S!.tileX(c) + (a < 1.5 ? Math.sin(a * 9) * 0.06 : 0);
    // cracks: each hit darkens the bricks one step and knocks them a little out of line
    const wall = WALLS.find((w) => w.r === r)!, k = taken(wall, t);
    const shade = [[C["63c74d"], C["3e8948"]], [C["3e8948"], C["265c42"]], [C["3e8948"], C["265c42"]], [C["265c42"], C["3e8948"]]][Math.min(3, k)];
    b.mats.forEach((m, i) => { m.color.set(shade[(i >> 1) % 2]); m.emissive.set(a < 1 ? C["63c74d"] : C["181425"]); });
    b.group.children.forEach((piece, i) => { piece.rotation.y = k ? (hash(r * 13 + c * 5 + i) - 0.5) * 0.12 * k : 0; piece.rotation.z = k ? (hash(i + r + c * 3) - 0.5) * 0.08 * k : 0; });
    if (brk && t >= brk.tick && t < brk.tick + 10) {
      const age = t - brk.tick;
      for (let i = 0; i < 6; i++) {
        const ang = hash(r * 31 + c * 7 + i) * Math.PI * 2, sp = 0.12 + hash(i + c) * 0.1;
        bits.push({ x: S!.tileX(c) + Math.cos(ang) * sp * age, y: Math.max(0.1, 0.4 + 0.25 * age - 0.04 * age * age), z: S!.tileZ(r) + Math.sin(ang) * sp * age, c: i % 2 ? C["63c74d"] : C["3e8948"], s: 2.4 * (1 - age / 10) });
      }
    }
  });
  // balls, trails, contact flashes
  for (const n of NAMES) {
    const b = S.balls[n], home = t >= HOME[n];
    const place = ORDER.indexOf(n), cross = pos(n, HOME[n]), slot = SLOTS[place], g = smooth((t - HOME[n]) / 5);
    const p = home ? { x: cross.x + (slot[0] - cross.x) * g, y: cross.y + (slot[1] - cross.y) * g } : pos(n, t), R = T.ballR;
    const last = EV[n].filter((e) => e.tick <= t).pop();
    const a = last ? t - last.tick : 9;
    const squash = a < 0.6 ? 1.25 - a * 0.4 : 1;
    // the winner bounces on its square once everyone is home
    const hop = place === 0 && t >= RESULTS ? Math.abs(Math.sin((t - RESULTS) * Math.PI / 4)) * 0.35 : 0;
    b.mesh.position.set(p.x - T.map[0].length / 2, R * (place === 0 && home ? 1.5 : 1) + hop, p.y - T.map.length / 2);
    b.mesh.scale.setScalar(R * squash * (place === 0 && home ? 1.5 : 1));
    b.mat.emissiveIntensity = a < 1.2 ? 1.2 * (1 - a / 1.2) + 0.25 : 0.25;
    b.light.position.set(b.mesh.position.x, 0.6, b.mesh.position.z);
    b.light.intensity = home ? (place === 0 ? 5 : 1.5) : 1.5 + (a < 1.2 ? 4 * (1 - a / 1.2) : 0);
    b.trail.forEach((m, k) => {
      const q = pos(n, t - (k + 1) * 0.35);
      m.visible = !home && t > 0;
      m.position.set(q.x - T.map[0].length / 2, R * 0.8, q.y - T.map.length / 2);
    });
    b.ring.position.set(b.mesh.position.x, 0.02, b.mesh.position.z);
    b.ringMat.opacity = !home && a < 1.5 ? 1 - a / 1.5 : 0;
    b.ring.scale.setScalar(1 + a * 0.6);
    for (const e of EV[n]) {
      const age = t - e.tick;
      if (age < 0 || age > 3 || e.kind === "finish") continue;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + hash(e.tick + i) * 0.8, r = 0.15 + age * 0.22;
        bits.push({ x: e.x - T.map[0].length / 2 + Math.cos(ang) * r, y: R + age * 0.1, z: e.y - T.map.length / 2 + Math.sin(ang) * r, c: i % 2 ? BALL_COLORS[n] : C["ffffff"], s: 1.1 * (1 - age / 3) });
      }
    }
  }
  S.sparks.forEach((m, i) => {
    const b = bits[i];
    m.visible = !!b && b.s > 0.05 && i < N_SPARKS;
    if (!b) return;
    m.position.set(b.x, b.y, b.z);
    m.scale.setScalar(b.s);
    S!.sparkMats[i].color.set(b.c);
  });
  // finish lamps light in finishing order, in the finisher's colour
  S.finishLamps.forEach((m, k) => m.color.set(t >= HOME[ORDER[k]] ? BALL_COLORS[ORDER[k]] : C["262b44"]));
  // beat: the neon strips pulse on every beat
  const beatAge = (((f % T.framesPerBeat) + T.framesPerBeat) % T.framesPerBeat) / T.framesPerBeat;
  S.neon.forEach((m, i) => m.color.set(beatAge < 0.3 ? (i < 4 ? C["ffffff"] : C["f6757a"]) : i < 4 ? [C["b55088"], C["2ce8f5"], C["feae34"], C["b55088"]][i] : C["b55088"]));
  camera(f, t);
  S.renderer.render(S.scene, S.camera);
}

/** wide on the whole maze for the start, then a high 3/4 view that follows the race, wide again for the finish */
function camera(f: number, t: number) {
  const ROWS = T.map.length;
  // follow point: the mean of the leader and the pack, smoothed over the last 1.5 beats (pure: re-sampled each frame)
  let fz = 0, fx = 0, nS = 0;
  for (let k = 0; k < 12; k++) {
    const tt = t - k * 0.5;
    const st = standings(Math.max(0, tt)).filter((n) => tt < HOME[n] + 2);
    if (!st.length) continue;
    const pl = pos(st[0], Math.max(0, tt)), pk = st.map((n) => pos(n, Math.max(0, tt)));
    const my = pk.reduce((s, p) => s + p.y, 0) / pk.length, mx = pk.reduce((s, p) => s + p.x, 0) / pk.length;
    fz += 0.6 * pl.y + 0.4 * my; fx += 0.6 * pl.x + 0.4 * mx; nS++;
  }
  fz = nS ? fz / nS - ROWS / 2 : 0; fx = nS ? fx / nS - T.map[0].length / 2 : 0;
  const ease = (x: number) => x * x * (3 - 2 * x);
  const zoomIn = ease(Math.min(1, Math.max(0, (t + 4) / 20)));
  const zoomOut = 0;
  const k = zoomIn * (1 - zoomOut);
  let tx = fx * 0.25 * k, tz = fz * 0.85 * k, dist = 47 - 15 * k, tilt = 1.3 - 0.1 * k, look = tz - 2.2 * (1 - k);
  // the results: down onto the finish pad, where the four stand in place order
  const e = smooth((t - LAST_HOME) / 14);
  const px = 2 - T.map[0].length / 2, pz = 24 - ROWS / 2;
  tx += (px - tx) * e; dist += (11 - dist) * e; tilt += (1.05 - tilt) * e; look += (pz + 1.0 - look) * e; tz += (pz + 1.0 - tz) * e;
  S!.camera.position.set(tx, Math.sin(tilt) * dist, tz + Math.cos(tilt) * dist);
  S!.camera.lookAt(tx, 0, look);
  S!.camera.updateMatrixWorld();
  void f;
}

const PLACE = ["1ST", "2ND", "3RD", "4TH"];
function drawHud(ov: CanvasRenderingContext2D, f: number) {
  const { text, panel, rect } = pixelKit(ov);
  const t = tickAt(f);
  panel(M, 26, W - 2 * M, 30, C["c0cbdc"]);
  text(t < HOME[ORDER[0]] ? "FIRST TO THE FLAG WINS" : `${ORDER[0].toUpperCase()} WINS!`, W / 2, 33, "s16", t < HOME[ORDER[0]] ? C["fee761"] : BALL_COLORS[ORDER[0]], "c");
  // live standings: four chips in race order
  const st = standings(Math.max(0, t));
  const cw = (W - 2 * M - 12) / 4;
  st.forEach((n, i) => {
    const x = M + i * (cw + 4), y = 62;
    const done = t >= HOME[n];
    panel(x, y, cw, 24, BALL_COLORS[n]);
    rect(x + 6, y + 7, 10, 10, BALL_COLORS[n]);
    text(done ? `${PLACE[ORDER.indexOf(n)]}` : `${i + 1}`, x + cw - 6, y + 5, "s16", done ? C["fee761"] : C["ead4aa"], "r");
  });
  if (t < 0) { panel(M, 96, W - 2 * M, 30, C["fee761"]); text("PICK A COLOR!", W / 2, 103, "s16", C["fee761"], "c"); }
  // every brick wall shows the hits it has left; on the break it says so
  for (const w of WALLS) {
    if (t >= w.brk + 8 || t >= RESULTS - 6) continue;
    const v = new THREE.Vector3(w.cx - T.map[0].length / 2, 1.3, w.r + 0.5 - T.map.length / 2).project(S!.camera);
    const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
    if (x < 10 || x > W - 10 || y < 96 || y > 590) continue;
    if (t >= w.brk) { panel(x - 40, y - 12, 80, 24, C["63c74d"]); text("BREAK!", x, y - 7, "s16", C["fee761"], "c"); continue; }
    const left = HITS - taken(w, t), last = w.hits.filter((e) => e.tick <= t).pop(), flash = last && t - last.tick < 1.5;
    panel(x - 13, y - 12, 26, 24, flash ? C["ffffff"] : C["63c74d"]);
    text(String(left), x + 1, y - 8, "p16", flash ? C["fee761"] : C["ead4aa"], "c");
  }
  // the win: a banner the moment the winner crosses
  const win = ORDER[0], wc = BALL_COLORS[win], secs = (n: Name) => (HOME[n] * FPT) / 30;
  if (t >= HOME[win] && t < HOME[win] + 28) {
    const flash = t - HOME[win] < 2;
    panel(M, 96, W - 2 * M, 68, flash ? C["ffffff"] : wc, flash ? C["ffffff"] : C["181425"]);
    text(`${win.toUpperCase()} WINS!`, W / 2, 108, "p24", wc, "c", C["181425"]);
    text(`BY ${(secs(ORDER[1]) - secs(win)).toFixed(2)} SEC`, W / 2, 140, "s16", flash ? C["181425"] : C["ead4aa"], "c");
  }
  // the results, once everyone is home
  if (t >= RESULTS) {
    const y0 = 316;
    panel(M, y0, W - 2 * M, 192, wc);
    text("WINNER", W / 2, y0 + 10, "s16", C["ead4aa"], "c");
    text(win.toUpperCase(), W / 2, y0 + 32, "p32", wc, "c", C["181425"]);
    ORDER.forEach((n, i) => {
      const y = y0 + 80 + i * 26;
      if (t < RESULTS + 2 + i * 2) return; // the rows come in one by one
      text(PLACE[i], M + 14, y, "s16", i === 0 ? C["fee761"] : C["ead4aa"]);
      rect(M + 70, y + 2, 12, 12, BALL_COLORS[n]);
      text(n.toUpperCase(), M + 92, y, "s16", BALL_COLORS[n]);
      text(i === 0 ? `${secs(n).toFixed(1)} S` : `+${(secs(n) - secs(win)).toFixed(2)} S`, W - M - 14, y, "s16", C["ead4aa"], "r");
    });
  }
}

export const ColorMazeVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
  const current = useCurrentFrame();
  const f = coverFrame ?? current;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading pixel fonts"));
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    fontsReady.then(() => { setReady(true); continueRender(handle); }).catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);
  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    if (!ovRef.current) { ovRef.current = document.createElement("canvas"); ovRef.current.width = W; ovRef.current.height = H; }
    const ctx = canvasRef.current.getContext("2d", { willReadFrequently: true })!;
    const ov = ovRef.current.getContext("2d", { willReadFrequently: true })!;
    render3D(f);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(S!.renderer.domElement, 0, 0);
    ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);
    ov.clearRect(0, 0, W, H);
    drawHud(ov, f);
    if (coverFrame !== undefined) { // cover only: the headline inside the centre 3:4 crop (y 80-560)
      const k = pixelKit(ov);
      k.panel(M, 452, W - 2 * M, 76, C["fee761"]);
      k.text("WHICH COLOR", W / 2, 464, "p24", C["fee761"], "c", C["181425"]);
      k.text("WINS?", W / 2, 494, "p24", C["ffffff"], "c", C["181425"]);
    }
    pixelKit(ov).text("@squarewavelab", W / 2, 606, "s16", C["ead4aa"], "c", C["3e2731"]);
    ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
    ctx.drawImage(ov.canvas, 0, 0);
  }, [f, ready, coverFrame]);
  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }} />
      {coverFrame === undefined ? <Audio src={staticFile("color-maze/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const ColorMaze = () => (
  <Composition id="ColorMaze" component={ColorMazeVideo} durationInFrames={DURATION} fps={30} width={W * SCALE} height={H * SCALE} />
);
/** Reel cover (9:16): mid-race, green hammering the bottom wall, no result shown. */
export const ColorMazeCover = () => (
  <Still id="ColorMazeCover" component={ColorMazeVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: COVER_FRAME }} />
);
const COVER_FRAME = Math.round((LEAD + 262) * FPT);
void TRAIL;
