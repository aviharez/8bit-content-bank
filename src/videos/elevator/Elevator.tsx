import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, buildScene, Cam, CABLE_X, CAR, GOV, JAW_Y, LiftScene, Pose, project, RAIL_X, ROPE_A, ROPE_Z } from "./scene";
import timeline from "../../../public/elevator/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/elevator/timeline.json (sims/elevator.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type V3 = [number, number, number];
type Frame = {
  cam: { a: string; b: string; t: number }; carY: number; cables: number[]; travel: number; govAngle: number; weights: number;
  jaw: number; lever: number; sparks: number; sparkSeed: number; heat: number; hi: number[]; strand: { i: number; v: number };
  lamp: number; revs: number; warn: number; windows: number; floorLit: number; meter: number; xray: number; rewind: number;
  slow: boolean; tag: number; recap: boolean; cablesN: number; title: string; letters: number; titleFlash: number;
};
type TL = { fps: number; framesPerBeat: number; totalFrames: number; frames: Frame[] };
const T = timeline as unknown as TL;
const FPS = T.fps, FPB = T.framesPerBeat, DURATION = T.totalFrames;

const SHOTS: Record<string, Cam> = {
  wide: { pos: [44, 36, 92], target: [3.5, 27.5, 0], fov: 40 },
  snapLow: { pos: [22, 36, 44], target: [1, 31, 0], fov: 40 },
  snapTop: { pos: [22, 44, 44], target: [1, 39.5, 0], fov: 40 },
  gov: { pos: [15, 48.5, 19], target: [9.2, 44.2, 1.5], fov: 40 },
  gear: { pos: [12, 12, 33], target: [5.6, 10.6, 0.5], fov: 40 },
  gearHi: { pos: [14, 25, 36], target: [5.0, 22.8, 0.5], fov: 40 },
  held: { pos: [30, 30, 62], target: [3.5, 24, 0], fov: 40 },
};

type Arrow = { a: V3; b: V3; c: string };
type Tag = { n: string; l1: string; l2: string; at: (y: number) => V3; dx: number; dy: number; arrows: (y: number) => Arrow[] };
const RED = C["ff0044"], YEL = C["fee761"];
const TAGS: Tag[] = [
  {
    n: "1", l1: "TOO FAST:", l2: "WEIGHTS SWING OUT", at: () => [GOV.x, GOV.y - GOV.r - 2.4, 1], dx: -60, dy: 0,
    arrows: () => [
      { a: [GOV.x + 1.9, GOV.y + 1.3, 2.6], b: [GOV.x + 3.0, GOV.y + 2.1, 2.6], c: RED },
      { a: [GOV.x - 1.9, GOV.y - 1.3, 2.6], b: [GOV.x - 3.0, GOV.y - 2.1, 2.6], c: RED },
    ],
  },
  {
    n: "2", l1: "THEY TRIP THE JAW:", l2: "RED ROPE GRABBED", at: () => [ROPE_A, JAW_Y - 1.2, ROPE_Z], dx: -40, dy: 26,
    arrows: () => [
      { a: [ROPE_A - 2.4, JAW_Y, ROPE_Z], b: [ROPE_A - 0.9, JAW_Y, ROPE_Z], c: YEL },
      { a: [ROPE_A + 2.4, JAW_Y, ROPE_Z], b: [ROPE_A + 0.9, JAW_Y, ROPE_Z], c: YEL },
    ],
  },
  {
    n: "3", l1: "ROPE STOPS, CAR FALLS:", l2: "WEDGES PULLED UP", at: (y) => [ROPE_A, y + 4.5, ROPE_Z], dx: -30, dy: 0,
    arrows: (y) => [
      { a: [ROPE_A + 1.2, y + CAR.h + 0.8, ROPE_Z], b: [ROPE_A + 1.2, y + CAR.h + 3.2, ROPE_Z], c: YEL },
      { a: [RAIL_X + 1.4, y - 3.6, 1.0], b: [RAIL_X + 1.4, y - 1.2, 1.0], c: YEL },
      { a: [3.2, y + 6.0, CAR.d / 2 + 0.6], b: [3.2, y + 2.6, CAR.d / 2 + 0.6], c: RED },
    ],
  },
  {
    n: "4", l1: "WEDGES SQUEEZE", l2: "THE RAILS: STOP", at: (y) => [RAIL_X, y + 4.5, ROPE_Z], dx: -30, dy: 0,
    arrows: (y) => [
      { a: [RAIL_X + 2.6, y - 1.4, 1.0], b: [RAIL_X + 0.9, y - 1.4, 1.0], c: YEL },
      { a: [-RAIL_X - 2.6, y - 1.4, 1.0], b: [-RAIL_X - 0.9, y - 1.4, 1.0], c: YEL },
    ],
  },
];
/** where each link of the chain sits (the recap's number badges) */
const LINKS = (y: number): V3[] => [[GOV.x + 2.4, GOV.y + 1.2, 2.6], [ROPE_A, JAW_Y, ROPE_Z], [ROPE_A, y + CAR.h + 1.0, ROPE_Z], [RAIL_X, y - 1.4, 1.0]];

let S: LiftScene | null = null;

function arrow(ov: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c: string) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  ov.strokeStyle = C["181425"]; ov.lineWidth = 6; ov.lineCap = "square";
  ov.beginPath(); ov.moveTo(x0, y0); ov.lineTo(x1, y1); ov.stroke();
  ov.strokeStyle = c; ov.lineWidth = 3;
  ov.beginPath(); ov.moveTo(x0, y0); ov.lineTo(x1 - ux * 4, y1 - uy * 4); ov.stroke();
  const hx = x1 - ux * 9, hy = y1 - uy * 9;
  ov.fillStyle = c;
  ov.beginPath(); ov.moveTo(x1, y1); ov.lineTo(hx - uy * 6, hy + ux * 6); ov.lineTo(hx + uy * 6, hy - ux * 6); ov.closePath(); ov.fill();
}

function render3D(fr: Frame) {
  S ??= buildScene(W, H);
  const pose: Pose = {
    cam: { from: SHOTS[fr.cam.a], to: SHOTS[fr.cam.b], t: fr.cam.t }, carY: fr.carY, cables: fr.cables, travel: fr.travel,
    govAngle: fr.govAngle, weights: fr.weights, jaw: fr.jaw, lever: fr.lever, wedge: fr.lever, sparks: fr.sparks, sparkSeed: fr.sparkSeed,
    lamp: fr.lamp, floorLit: fr.floorLit, warn: fr.warn, windows: fr.windows, carDark: 0, rewind: fr.rewind, xray: fr.xray,
    hi: fr.hi, heat: fr.heat,
  };
  applyPose(S, pose);
  S.renderer.render(S.scene, S.camera);
  return S;
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = T.frames[f];
  const s = render3D(fr);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(s.renderer.domElement, 0, 0);
  if (fr.rewind) {
    // the tape rewinds: a cold tint and rolling bands
    ctx.fillStyle = "rgba(44,232,245,0.10)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    for (let k = 0; k < 3; k++) ctx.fillRect(0, ((f * 23 + k * 211) % (H + 40)) - 20, W, 6);
  }
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel, measure, rect } = pixelKit(ov);
  const P = (v: V3) => project(s, v, W, H);

  // the strands pinging off the cables in the build
  if (fr.strand.v > 0.05) {
    const [x, y] = P([CABLE_X[fr.strand.i], fr.carY + CAR.h + 3, 0]);
    const r = Math.round(5 + 12 * fr.strand.v);
    rect(x - r, y - 1, 2 * r, 3, C["ffffff"]);
    rect(x - 1, y - r, 3, 2 * r, C["ffffff"]);
    const d = Math.round(r * 0.7);
    for (let k = 0; k < d; k += 2) { rect(x + k, y - k, 2, 2, YEL); rect(x - k, y - k, 2, 2, YEL); rect(x + k, y + k, 2, 2, YEL); rect(x - k, y + k, 2, 2, YEL); }
    rect(x - 3, y - 3, 7, 7, YEL);
  }

  // slow-mo: one numbered step at a time, with arrows on the parts
  if (fr.tag > 0 && !fr.recap) {
    const tg = TAGS[fr.tag - 1];
    tg.arrows(fr.carY).forEach((a) => { const [x0, y0] = P(a.a), [x1, y1] = P(a.b); arrow(ov, x0, y0, x1, y1, a.c); });
    const [x, y] = P(tg.at(fr.carY));
    const tx = Math.max(M + 4, Math.min(W - M - 4, x + tg.dx)), ty = Math.max(160, Math.min(462, y + tg.dy));
    const w = Math.max(measure(tg.l1, "p8"), measure(tg.l2, "p8")) + 34;
    const bx = Math.max(M, Math.min(W - M - w, tx - w / 2));
    panel(bx, ty, w, 30, YEL);
    rect(bx, ty, 20, 30, YEL);
    text(tg.n, bx + 6, ty + 11, "p8", C["181425"]);
    text(tg.l1, bx + 26, ty + 6, "p8", C["ffffff"]);
    text(tg.l2, bx + 26, ty + 17, "p8", C["ffffff"]);
  }
  // recap: each link of the chain gets its number as it lights up
  if (fr.recap) {
    LINKS(fr.carY).forEach((v, k) => {
      const [x, y] = P(v);
      const on = fr.hi[k] > 0.15;
      rect(x - 9, y - 9, 18, 18, on ? YEL : C["262b44"]);
      text(String(k + 1), x - 3, y - 4, "p8", on ? C["181425"] : C["8b9bb4"]);
    });
  }

  // HUD: the title, then the two readouts
  const top = 30;
  const held = fr.title === "IT HELD!";
  panel(M, top, W - 2 * M, 34, held ? C["63c74d"] : C["c0cbdc"]);
  const title = held ? fr.title.slice(0, fr.letters) : fr.title;
  text(title, W / 2 - measure(fr.title, "p16") / 2, top + 10, "p16", held ? (fr.titleFlash > 0.5 ? C["ffffff"] : C["63c74d"]) : YEL, "l", C["be4a2f"]);
  panel(M, top + 40, W - 2 * M, 50);
  const intact = 4 - fr.cablesN;
  text("CABLES", M + 10, top + 46, "s16", C["8b9bb4"]);
  text(`${intact}/4`, M + 10, top + 64, "p16", intact === 4 ? C["ffffff"] : RED, "l", C["181425"]);
  text("FALL SPEED", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
  const mx = 150, mw = W - M - 10 - mx, my = top + 66;
  rect(mx, my, mw, 10, C["262b44"]);
  const fill = Math.round(mw * fr.meter);
  rect(mx, my, fill, 10, fr.meter > 0.6 ? RED : C["63c74d"]);
  if (fill > 3 && fr.revs > 0.3) rect(mx + fill - 3, my, 3, 10, C["ffffff"]);
  rect(mx + Math.round(mw * 0.6), my - 3, 2, 16, C["ffffff"]);
  if (fr.meter > 0.6) text("TOO FAST", mx + Math.round(mw * 0.6) - 2, my + 14, "p8", RED, "r");
  if (fr.slow) {
    panel(M, top + 96, 92, 22, C["2ce8f5"]);
    text("SLOW-MO", M + 46, top + 101, "p8", C["2ce8f5"], "c");
  }
  if (fr.rewind) {
    panel(W - M - 64, top + 96, 64, 22, C["c0cbdc"]);
    text("<<", W - M - 32, top + 101, "p8", C["ffffff"], "c");
  }
  if (cover) {
    // the cover's own headline, inside the centre 3:4 crop (y 80-560)
    panel(M, 452, W - 2 * M, 62, RED);
    text("ALL 4 CABLES SNAP", W / 2, 462, "p16", C["ffffff"], "c", C["181425"]);
    text("WHAT STOPS IT?", W / 2, 488, "p16", YEL, "c", C["181425"]);
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const ElevatorVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("elevator/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const Elevator = () => (
  <Composition id="Elevator" component={ElevatorVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the drop, wide: no cables, the meter past TOO FAST. */
export const ElevatorCover = () => (
  <Still id="ElevatorCover" component={ElevatorVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 690 }} />
);
