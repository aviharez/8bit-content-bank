import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, buildScene, H, LAMPS, PAPER, QuakeScene, render, SEG, W } from "./scene";

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
import timeline from "../../../public/earthquake/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. Everything is read from public/earthquake/timeline.json
// (sims/earthquake.ts), which the music is composed from too: the recorder's two pens draw the two voices you hear.
const SCALE = 3, M = 28;
type Frame = {
  b: number; ch: number; y: number; y2: number | null; lean: number; ball: number; kick: number; rumble: number; hat: number;
  jolt: number; sx: number; sy: number; power: number; mag: number; lit: number[][]; flash: number; ballFree: number;
  zoom: number; pull: number; topFall: number; floorsLeft: number; floorHit: number; dust: number;
};
type Chapter = { n: string; name: string; from: number; to: number; formula: string; words: string; mag: number };
type Ev = { beat: number; instrument: string; tone?: number };
type TL = { fps: number; framesPerBeat: number; totalFrames: number; frames: Frame[]; chapters: Chapter[]; events: Ev[] };
const T = timeline as unknown as TL;
const FPS = T.fps, FPB = T.framesPerBeat, DURATION = T.totalFrames, BEATS = DURATION / FPB;
const JOLTS = T.events.filter((e) => e.instrument === "jolt");
const FLOORS = T.events.filter((e) => e.instrument === "floor");
const CRASH = T.events.find((e) => e.instrument === "crash")!.beat;

/** Debris in flight: two pieces thrown out of each floor that gives way, twenty from the top half's crash. */
function debrisAt(b: number): number[][] {
  const out: number[][] = [];
  const FLOOR_H = 52 / 56;
  FLOORS.forEach((e, i) => {
    const t = b - e.beat;
    for (let k = 0; k < 2; k++) {
      if (t < 0 || t > 1.4) { out.push(null as unknown as number[]); continue; }
      const n = i * 2 + k, dir = hash(n) < 0.5 ? -1 : 1;
      const y0 = (27 - i) * FLOOR_H;
      out.push([dir * (5.5 + 12 * t * (0.6 + hash(n + 1))), Math.max(0.6, y0 + 6 * t - 14 * t * t), 5.6 * (hash(n + 2) - 0.5) * 2 + 4 * t, 6 * t]);
    }
  });
  for (let n = 0; n < 24; n++) {
    const t = b - CRASH;
    if (t < 0 || t > 1.6) { out.push(null as unknown as number[]); continue; }
    const x0 = 10 + 44 * hash(n + 200);
    out.push([x0 + 10 * (hash(n + 201) - 0.5) * t, Math.max(0.6, 2 + 16 * hash(n + 202) * t - 14 * t * t), -8 + 16 * hash(n + 203) + 6 * t, 5 * t]);
  }
  return out;
}

let S: QuakeScene | null = null;

/** The value a pen writes at beat b (wrapping round the loop), jolts added as spikes to the tower's pen. */
function penAt(b: number, key: "y" | "y2", jolts = true): number | null {
  const bb = ((b % BEATS) + BEATS) % BEATS;
  const k = bb * FPB;
  const f0 = Math.floor(k), f1 = (f0 + 1) % DURATION, t = k - f0;
  const a = T.frames[f0][key], c = T.frames[f1][key];
  if (a === null || c === null) return a ?? null;
  let v = Math.abs(c - a) > 3 ? (t < 0.5 ? a : c) : a + (c - a) * t;
  if (key === "y" && jolts) for (const j of JOLTS) {
    const d = bb - j.beat;
    if (d >= 0 && d < 0.2) v += (j.tone ?? 12) * Math.exp(-d / 0.04); // the pen kicks up on the jolt and drops back
  }
  return v;
}

function drawPaper(g: CanvasRenderingContext2D, f: number) {
  const { rect } = pixelKit(g);
  const { x0, y0, x1, y1 } = PAPER;
  const fr = T.frames[f];
  // The paper stays still and the pen carriage sweeps left to right, one sweep a chapter (16 beats); like a monitor,
  // the new line writes over the last chapter's, with a blank gap just ahead of the pens.
  const SWEEP = 16, PXB = 18, SX = x0 + 6; // 18 px a beat: a sweep is 288 px
  const GAP = 10;
  const sweep0 = Math.floor(fr.b / SWEEP) * SWEEP;
  const penX = SX + Math.round((fr.b - sweep0) * PXB);
  const mid = Math.round((y0 + y1) / 2);
  const Y = (v: number) => Math.round(mid - Math.max(-24, Math.min(24, v)) * 1.35);
  rect(x0, y0, x1 - x0, y1 - y0, C["ead4aa"]);
  // the grid is printed on the paper: a line every beat, a heavy line every bar
  for (let k = 0; k <= SWEEP; k++) rect(SX + k * PXB, y0, 1, y1 - y0, k % 4 === 0 ? C["c28569"] : C["e4a672"]);
  for (const v of [-12, 0, 12]) rect(x0, Y(v), x1 - x0, 1, v === 0 ? C["c28569"] : C["e4a672"]);
  // which beat each column shows: this sweep up to the pen; past the gap, the last sweep (blank before the first)
  const beatAt = (x: number): number | null => {
    if (x <= penX) return sweep0 + (x - SX) / PXB;
    if (x <= penX + GAP || sweep0 === 0) return null;
    return sweep0 - SWEEP + (x - SX) / PXB;
  };
  const lastX = SX + SWEEP * PXB;
  for (const [key, ink] of [["y2", C["124e89"]], ["y", C["a22633"]]] as const) {
    let prev: number | null = null;
    for (let x = SX; x <= lastX; x++) {
      const b = beatAt(x);
      const v = b === null ? null : penAt(b, key, false);
      if (v === null) { prev = null; continue; }
      const y = Y(v);
      if (prev === null) rect(x, y, 1, 2, ink);
      else rect(x, Math.min(prev, y), 1, Math.abs(prev - y) + 2, ink);
      prev = y;
    }
  }
  // the aftershocks: one spike per jolt, from the line to the jolt's height, where the pen was when it hit
  for (const j of JOLTS) {
    const x = SX + Math.round((j.beat - Math.floor(j.beat / SWEEP) * SWEEP) * PXB);
    const b = beatAt(x);
    if (b === null || Math.abs(b - j.beat) > 0.5 / PXB) continue;
    const base = Y(penAt(j.beat, "y", false) ?? 0), top = Y((penAt(j.beat, "y", false) ?? 0) + (j.tone ?? 12));
    rect(x, top, 1, base - top + 2, C["a22633"]);
  }
  // the pen carriage: a rail across the paper at the pens, a nib per pen
  rect(penX, y0, 1, y1 - y0, C["8b9bb4"]);
  rect(penX - 3, y0 - 3, 7, 4, C["5a6988"]);
  rect(penX - 3, y1 - 1, 7, 4, C["5a6988"]);
  const pen = (v: number | null, ink: string) => {
    if (v === null) return;
    const y = Y(v);
    rect(penX - 2, y - 2, 5, 5, ink);
    rect(penX - 1, y - 1, 3, 3, C["ffffff"]);
  };
  pen(penAt(fr.b, "y2"), C["124e89"]);
  pen(penAt(fr.b, "y"), C["e43b44"]);
}

/** A seven-segment digit (3 px strokes) for the magnitude readout. */
const SEGS: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};
function seg7(g: CanvasRenderingContext2D, ch: string, x: number, y: number, on: string, off: string) {
  const w = 18, h = 30, t = 3;
  const s: Record<string, [number, number, number, number]> = {
    a: [t, 0, w - 2 * t, t], b: [w - t, t, t, h / 2 - t], c: [w - t, h / 2, t, h / 2 - t], d: [t, h - t, w - 2 * t, t],
    e: [0, h / 2, t, h / 2 - t], f: [0, t, t, h / 2 - t], g: [t, h / 2 - 1, w - 2 * t, t],
  };
  for (const k of "abcdefg") {
    const [a, b, c, d] = s[k];
    g.fillStyle = (SEGS[ch] ?? "").includes(k) ? on : off;
    g.fillRect(x + a, y + b, c, d);
  }
}

function drawFrame(ctx: CanvasRenderingContext2D, sc: CanvasRenderingContext2D, pan: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = T.frames[f];
  S ??= buildScene();
  applyPose(S, {
    lean: fr.lean, ball: fr.ball, ballFree: fr.ballFree, hat: fr.hat, kick: fr.kick, rumble: fr.rumble, power: fr.power, lit: fr.lit,
    frame: f, ch: fr.ch, zoom: fr.zoom, topFall: fr.topFall, floorsLeft: fr.floorsLeft, dust: fr.dust, debris: debrisAt(fr.b),
  });
  const view = render(S, fr.zoom, fr.pull, fr.sx, fr.sy);
  // the scene layer: 3D, dithered onto the palette, then the console's paper and digits, crisp, scaled with the room
  sc.clearRect(0, 0, W, H);
  sc.drawImage(S.renderer.domElement, 0, 0);
  sc.putImageData(quantize(sc.getImageData(0, 0, W, H), 34, false), 0, 0);
  if (view.visible) {
    drawConsole(pan, f);
    sc.imageSmoothingEnabled = false;
    sc.setTransform(view.m, 0, 0, view.m, view.a, view.b);
    sc.drawImage(pan.canvas, 0, 0);
    sc.setTransform(1, 0, 0, 1, 0, 0);
  }

  ctx.fillStyle = C["181425"];
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(sc.canvas, 0, 0); // the console is bolted down: only the world outside shakes (in render)

  // the UI layer: title, the story's words, the watermark (steady while the room shakes)
  ov.clearRect(0, 0, W, H);
  const u = pixelKit(ov);
  const ch = T.chapters[fr.ch];
  if (fr.zoom === 0) {
    u.panel(M, 22, W - 2 * M, 46, C["ff0044"], C["a22633"]);
    u.text("WILL IT FALL?", W / 2, 29, "p16", C["ffffff"], "c", C["181425"]);
    u.text("THE TOWER'S SENSORS, AS SOUND", W / 2, 48, "s16", C["ead4aa"], "c");
    if (!cover) u.text(ch.words, W / 2, 236, "p16", C["ff0044"], "c", C["181425"]);
  } else if (fr.zoom >= 1 && !cover) {
    u.text(ch.words, W / 2, 34, "p16", C["ff0044"], "c", C["181425"]);
    u.text(ch.formula, W / 2, 56, "p8", C["fee761"], "c", C["181425"]);
  }
  if (cover) {
    u.panel(M, 300, W - 2 * M, 54, C["ff0044"], C["a22633"]);
    u.text("BUILT FOR QUAKES", W / 2, 309, "p16", C["ffffff"], "c", C["181425"]);
    u.text("THEN THIS ONE HIT", W / 2, 331, "p16", C["fee761"], "c", C["181425"]);
  }
  u.text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
  if (fr.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fr.flash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);
  }
}

/** The console's 2D parts at the room's base frame: the recorder paper, the chapter, the magnitude, the formula tape. */
function drawConsole(sc: CanvasRenderingContext2D, f: number) {
  const fr = T.frames[f];
  sc.clearRect(0, 0, W, H);
  drawPaper(sc, f);
  const { text, rect } = pixelKit(sc);
  const ch = T.chapters[fr.ch];
  text(`${ch.n} ${ch.name}`, PAPER.x0, LAMPS.y - 6, "s16", C["ead4aa"], "l", C["181425"]);
  // the magnitude: M x.x in red segments
  text("QUAKE", SEG.x0 + 6, SEG.y0 + 2, "s16", C["c0cbdc"], "l", C["181425"]);
  const hot = fr.mag >= 7 ? C["ff0044"] : fr.mag >= 5 ? C["f77622"] : C["feae34"];
  const digits = fr.mag.toFixed(1);
  rect(SEG.x0 + 30, SEG.y0 + 30, 0, 0, hot);
  text("M", SEG.x0 + 14, SEG.y0 + 30, "p16", hot);
  seg7(sc, digits[0], SEG.x0 + 46, SEG.y0 + 24, hot, C["3e2731"]);
  rect(SEG.x0 + 70, SEG.y0 + 50, 4, 4, hot);
  seg7(sc, digits[2], SEG.x0 + 80, SEG.y0 + 24, hot, C["3e2731"]);
  text(fr.mag >= 7 ? "MAJOR" : fr.mag >= 5 ? "STRONG" : fr.mag > 0 ? "LIGHT" : "CALM", SEG.x1 - 8, SEG.y0 + 34, "s16", hot, "r");
  text("TILT", 148, 452, "s16", C["c0cbdc"], "r", C["181425"]);
  // which pen is which: tags on the pen rail
  text("TOWER", PAPER.x1 - 2, PAPER.y1 + 4, "p8", C["e43b44"], "r", C["181425"]);
  text("BALL", PAPER.x1 - 50, PAPER.y1 + 4, "p8", C["2ce8f5"], "r", C["181425"]);

  // the formula, on a tape across the recorder's top
  rect(PAPER.x0, 285, PAPER.x1 - PAPER.x0, 13, C["fee761"]);
  text(ch.formula, W / 2, 288, "p8", C["181425"], "c");
}

export const EarthquakeVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
  const current = useCurrentFrame();
  const f = coverFrame ?? current;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layers = useRef<{ sc: CanvasRenderingContext2D; pan: CanvasRenderingContext2D; ov: CanvasRenderingContext2D } | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading pixel fonts"));
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    fontsReady.then(() => { setReady(true); continueRender(handle); }).catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);
  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    if (!layers.current) {
      const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d", { willReadFrequently: true })!; };
      layers.current = { sc: mk(), pan: mk(), ov: mk() };
    }
    drawFrame(canvasRef.current.getContext("2d", { willReadFrequently: true })!, layers.current.sc, layers.current.pan, layers.current.ov, f, coverFrame !== undefined);
  }, [f, ready, coverFrame]);
  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }} />
      {coverFrame === undefined ? <Audio src={staticFile("earthquake/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const Earthquake = () => (
  <Composition id="Earthquake" component={EarthquakeVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the top half tipping over. */
export const EarthquakeCover = () => (
  <Still id="EarthquakeCover" component={EarthquakeVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: Math.round(81.4 * FPB) }} />
);
