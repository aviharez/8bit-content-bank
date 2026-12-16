import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, BridgeScene, buildScene, Pose } from "./scene";
import timeline from "../../../public/bridge/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. Everything is read from public/bridge/timeline.json
// (sims/bridge.ts), which the music is composed from too: the monitor draws the same function the lead plays.
const W = 360, H = 640, SCALE = 3, M = 28;
type Frame = {
  b: number; ch: number; y: number | null; y2: number | null; windKmh: number; wind: number; sway: number; twist: number;
  swayM: number; snapped: number; cablesLeft: number; fallen: number; deckLeft: number; kick: number; hat: number;
  hum: number; shudder: number; rings: number[][]; flash: number;
  cam: { x: number; y: number; d: number; el: number; az: number; roll: number };
};
type Chapter = { n: string; name: string; from: number; to: number; formula: string; words: string; range: number[] };
type Ev = { beat: number; instrument: string; tone?: number };
type TL = { fps: number; framesPerBeat: number; totalFrames: number; frames: Frame[]; chapters: Chapter[]; events: Ev[]; snapAt: number[]; dropAt: number[] };
const T = timeline as unknown as TL;
const FPS = T.fps, FPB = T.framesPerBeat, DURATION = T.totalFrames;
const SPIKES = T.events.filter((e) => ["snap"].includes(e.instrument));

const TRACE = (ch: number) => (ch <= 1 ? C["2ce8f5"] : ch <= 3 ? C["feae34"] : ch === 4 ? C["ff0044"] : C["c0cbdc"]);

let S: BridgeScene | null = null;

function render3D(fr: Frame) {
  S ??= buildScene(W, H);
  const pose: Pose = {
    b: fr.b, sway: fr.sway, twist: fr.twist, wind: fr.wind, kick: fr.kick, hat: fr.hat, hum: fr.hum, shudder: fr.shudder,
    snapAt: T.snapAt, dropAt: T.dropAt, rings: fr.rings, cam: fr.cam,
  };
  applyPose(S, pose);
  S.renderer.render(S.scene, S.camera);
  return S;
}

function drawMonitor(ov: CanvasRenderingContext2D, f: number, fr: Frame) {
  const { text, panel, rect } = pixelKit(ov);
  const ch = T.chapters[fr.ch];
  const col = TRACE(fr.ch);
  const top = 384;
  panel(M, top, W - 2 * M, 114, C["8b9bb4"]);
  text(`${ch.n} ${ch.name}`, M + 8, top + 7, "p8", col);
  T.chapters.forEach((c, k) => {
    const x = W - M - 8 - (T.chapters.length - k) * 12 + 2;
    rect(x, top + 6, 9, 9, k === fr.ch ? col : k < fr.ch ? C["5a6988"] : C["262b44"]);
  });
  // the graph: x = beats across the chapter, y = semitones (the pitch you hear)
  const gx = M + 8, gy = top + 21, gw = W - 2 * M - 16, gh = 54;
  rect(gx, gy, gw, gh, C["181425"]);
  for (let x = 0; x <= gw; x += 12) for (let y = 0; y <= gh; y += 9) rect(gx + x, gy + y, 1, 1, C["3a4466"]);
  const [lo, hi] = ch.range;
  const X = (b: number) => gx + ((b - ch.from) / (ch.to - ch.from)) * (gw - 1);
  const Y = (v: number) => gy + gh - 2 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (gh - 4);
  const start = Math.round(ch.from * FPB);
  const trace = (key: "y" | "y2", c: string) => {
    let prev: [number, number] | null = null;
    for (let k = start; k <= f; k++) {
      const v = T.frames[k][key];
      if (v === null) { prev = null; continue; }
      for (let s = 0; s < 4; s++) {
        const kk = Math.min(f, k + s / 4);
        const a = T.frames[Math.floor(kk)][key];
        if (a === null) continue;
        const p: [number, number] = [Math.round(X(kk / FPB)), Math.round(Y(a))];
        if (prev) {
          const y0 = Math.min(prev[1], p[1]), y1 = Math.max(prev[1], p[1]);
          rect(prev[0], y0, Math.max(1, p[0] - prev[0]), y1 - y0 + 2, c);
        }
        prev = p;
      }
    }
    if (prev) rect(prev[0] - 2, prev[1] - 2, 5, 5, C["ffffff"]);
  };
  // spikes: each bolt / leak spurt / bubble is a line up to its pitch
  for (const e of SPIKES) {
    if (e.beat < ch.from || e.beat >= ch.to || e.beat * FPB > f) continue;
    const x = Math.round(X(e.beat));
    const y = Math.round(Y(e.tone ?? 24));
    const base = Math.round(Y(lo + 1));
    rect(x, Math.min(y, base), 1, Math.abs(base - y) + 1, f - e.beat * FPB < 3 ? C["ffffff"] : C["2ce8f5"]);
  }
  trace("y2", C["5a6988"]);
  trace("y", col);
  rect(gx, top + 79, gw, 15, C["fee761"]);
  text(ch.formula, W / 2, top + 83, "p8", C["181425"], "c");
  text("HEIGHT = THE PITCH YOU HEAR", W / 2, top + 100, "p8", C["8b9bb4"], "c");
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = T.frames[f];
  const s = render3D(fr);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(s.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel } = pixelKit(ov);
  panel(M, 26, W - 2 * M, 46, C["ff0044"], C["a22633"]);
  text("WHY BRIDGES FALL", W / 2, 33, "p16", C["ffffff"], "c", C["181425"]);
  text("ITS SENSORS, AS SOUND", W / 2, 52, "s16", C["ead4aa"], "c");
  const half = (W - 2 * M - 6) / 2;
  const gale = fr.windKmh >= 100;
  panel(M, 78, half, 40, gale ? C["ff0044"] : C["8b9bb4"]);
  text("WIND", M + 8, 82, "s16", gale ? C["ff0044"] : C["8b9bb4"]);
  text(`${fr.windKmh} KM/H`, M + 8, 99, "p16", gale ? C["ff0044"] : fr.windKmh >= 70 ? C["feae34"] : C["ffffff"], "l", C["181425"]);
  // the right readout follows the story: how far it swings, then the cables left, then the deck left
  let label = "SWAY", value = `${fr.swayM.toFixed(1)} M`, hot = fr.swayM >= 4 ? C["ff0044"] : fr.swayM >= 2 ? C["feae34"] : C["ffffff"];
  if (fr.b >= 48 && fr.b < 64) { label = "CABLES"; value = `${fr.cablesLeft}/60`; hot = fr.cablesLeft < 20 ? C["ff0044"] : fr.cablesLeft < 45 ? C["feae34"] : C["ffffff"]; }
  else if (fr.b >= 64 && fr.b < 80) { label = "DECK LEFT"; value = `${fr.deckLeft}%`; hot = C["ff0044"]; }
  else if (fr.b >= 80 && fr.b < 95.5) { label = "BRIDGE"; value = "GONE"; hot = C["ff0044"]; }
  const edge = hot === C["ff0044"] ? C["ff0044"] : C["8b9bb4"];
  panel(W - M - half, 78, half, 40, edge);
  text(label, W - M - 8, 82, "s16", edge, "r");
  const blink = hot === C["ff0044"] && Math.floor(f / 6) % 2 === 0;
  text(value, W - M - 8, 99, "p16", blink ? C["ffffff"] : hot, "r", C["181425"]);
  if (!cover) text(T.chapters[fr.ch].words, W / 2, 362, "p16", C["ff0044"], "c", C["181425"]);
  drawMonitor(ov, f, fr);
  if (cover) {
    panel(M, 300, W - 2 * M, 54, C["ff0044"]);
    text("130 KM/H OF WIND", W / 2, 309, "p16", C["ffffff"], "c", C["181425"]);
    text("60 CABLES TO SNAP", W / 2, 331, "p16", C["fee761"], "c", C["181425"]);
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
  if (fr.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${fr.flash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);
  }
}

export const BridgeVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
  const current = useCurrentFrame();
  const f = coverFrame ?? current;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading pixel fonts"));
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    fontsReady.then(() => { setReady(true); continueRender(handle); }).catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);
  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    if (!overlayRef.current) {
      overlayRef.current = document.createElement("canvas");
      overlayRef.current.width = W;
      overlayRef.current.height = H;
    }
    drawFrame(canvasRef.current.getContext("2d", { willReadFrequently: true })!, overlayRef.current.getContext("2d", { willReadFrequently: true })!, f, coverFrame !== undefined);
  }, [f, ready, coverFrame]);
  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }} />
      {coverFrame === undefined ? <Audio src={staticFile("bridge/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const Bridge = () => (
  <Composition id="Bridge" component={BridgeVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the deck twisting as the cables snap. */
export const BridgeCover = () => (
  <Still id="BridgeCover" component={BridgeVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: Math.round(58 * FPB) }} />
);
