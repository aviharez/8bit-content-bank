import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, buildScene, Cam, DamScene, Pose } from "./scene";
import timeline from "../../../public/dam-break/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. Everything is read from public/dam-break/timeline.json
// (sims/dam-break.ts), which the music is composed from too: the monitor draws the same function the lead plays.
const W = 360, H = 640, SCALE = 3, M = 28;
type Frame = {
  b: number; ch: number; y: number | null; y2: number | null; level: number; surge: number; throb: number; heat: number;
  kick: number; hat: number; spurts: number[][]; splash: number[][]; crack: number; burst: number; flood: number;
  townDark: number; siren: number; flash: number; dark: number; cam: { a: string; b: string; t: number }; left: number; water: number;
};
type Chapter = { n: string; name: string; from: number; to: number; formula: string; words: string; range: number[] };
type Ev = { beat: number; instrument: string; tone?: number };
type TL = { fps: number; framesPerBeat: number; totalFrames: number; frames: Frame[]; chapters: Chapter[]; events: Ev[] };
const T = timeline as unknown as TL;
const FPS = T.fps, FPB = T.framesPerBeat, DURATION = T.totalFrames;
const SPIKES = T.events.filter((e) => ["drip", "gap", "last-drip", "echo"].includes(e.instrument));

const SHOTS: Record<string, Cam> = {
  wide: { pos: [14, 36, 110], target: [0, 6, 10], fov: 44 },
  close: { pos: [12, 35, 95], target: [0, 6, 10], fov: 44 },
  flood: { pos: [16, 40, 104], target: [0, 4, 12], fov: 46 },
};
const TRACE = (ch: number) => (ch <= 1 ? C["63c74d"] : ch <= 3 ? C["feae34"] : C["ff0044"]);

let S: DamScene | null = null;

function render3D(fr: Frame, f: number) {
  S ??= buildScene(W, H);
  const pose: Pose = {
    cam: { from: SHOTS[fr.cam.a], to: SHOTS[fr.cam.b], t: fr.cam.t }, level: fr.level, surge: fr.surge, throb: fr.throb,
    heat: fr.heat, kick: fr.kick, hat: fr.hat, spurts: fr.spurts, splash: fr.splash, crack: fr.crack, burst: fr.burst,
    flood: fr.flood, townDark: fr.townDark, siren: fr.siren, dark: fr.dark, frame: f,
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
      // sample between frames so fast pulses still draw their saw shape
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
  // spikes: each drip / gap spurt / splash is a line up to its pitch
  for (const e of SPIKES) {
    if (e.beat < ch.from || e.beat >= ch.to || e.beat * FPB > f) continue;
    const x = Math.round(X(e.beat));
    const y = Math.round(Y(e.tone ?? 24));
    const base = Math.round(Y(fr.ch === 3 ? 0 : lo + 1));
    rect(x, Math.min(y, base), 1, Math.abs(base - y) + 1, f - e.beat * FPB < 3 ? C["ffffff"] : C["2ce8f5"]);
  }
  trace("y", col);
  trace("y2", C["ffffff"]);
  // the formula strip and how to read it
  rect(gx, top + 79, gw, 15, C["fee761"]);
  text(ch.formula, W / 2, top + 83, "p8", C["181425"], "c");
  text("HEIGHT = THE PITCH YOU HEAR", W / 2, top + 100, "p8", C["8b9bb4"], "c");
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = T.frames[f];
  const s = render3D(fr, f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(s.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel } = pixelKit(ov);
  // the hook: title, the two readouts
  panel(M, 26, W - 2 * M, 46, C["ff0044"], C["a22633"]);
  text("HOW A DAM BREAKS", W / 2, 33, "p16", C["ffffff"], "c", C["181425"]);
  text("THE DAM'S SENSORS, AS SOUND", W / 2, 52, "s16", C["ead4aa"], "c");
  const half = (W - 2 * M - 6) / 2;
  panel(M, 78, half, 40);
  text("WATER", M + 8, 82, "s16", C["8b9bb4"]);
  text(`${fr.water}%`, M + 8, 99, "p16", fr.water >= 90 ? C["ff0044"] : fr.water >= 84 ? C["feae34"] : C["ffffff"], "l", C["181425"]);
  panel(W - M - half, 78, half, 40, fr.left <= 0 ? C["ff0044"] : C["8b9bb4"]);
  const broke = fr.left <= 0;
  text(broke ? "BREACHED" : "BREACH IN", W - M - 8, 82, "s16", broke ? C["ff0044"] : C["8b9bb4"], "r");
  const blink = broke && Math.floor(f / 6) % 2 === 0;
  text(`${fr.left.toFixed(1)} S`, W - M - 8, 99, "p16", broke ? (blink ? C["ffffff"] : C["ff0044"]) : fr.left < 6 ? C["feae34"] : C["ffffff"], "r", C["181425"]);
  // the plain-words beat of the story
  const words = T.chapters[fr.ch].words;
  if (!cover) text(words, W / 2, 362, "p16", C["ff0044"], "c", C["181425"]);
  drawMonitor(ov, f, fr);
  if (cover) {
    panel(M, 300, W - 2 * M, 54, C["ff0044"]);
    text("IT HELD FOR YEARS", W / 2, 309, "p16", C["ffffff"], "c", C["181425"]);
    text("THEN THIS:", W / 2, 331, "p16", C["fee761"], "c", C["181425"]);
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
  if (fr.flash > 0) {
    // the burst and the loop: everything goes white (dithered back onto the palette)
    ctx.fillStyle = `rgba(255,255,255,${fr.flash})`;
    ctx.fillRect(0, 0, W, H);
    ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);
  }
}

export const DamBreakVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("dam-break/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const DamBreak = () => (
  <Composition id="DamBreak" component={DamBreakVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the wall bursting, the flood on its way. */
export const DamBreakCover = () => (
  <Still id="DamBreakCover" component={DamBreakVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 800 }} />
);
