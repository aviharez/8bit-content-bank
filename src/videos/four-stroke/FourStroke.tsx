import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { buildScene, CRANK_R, CYL_X, EngineScene, HEAD_Y, N_BLOBS, PISTON_H, PIN_TO_TOP, pinY, setTube, STACK_END, VALVE_DX, VALVE_LIFT } from "./scene";
import timeline from "../../../public/four-stroke/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/four-stroke/timeline.json (sims/four-stroke.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type Frame = { s: number; open: boolean; rpm: number; sec: string; heat: number; fired: number; firedAge: number; cam: number[] };
type Ev = { beat: number; frame: number; instrument: string; action: string; cyl?: number };
type TL = { fps: number; framesPerBeat: number; totalFrames: number; slowmo: number; off: number[]; frames: Frame[]; events: Ev[] };
const T = timeline as unknown as TL;
const FPS = T.fps, DURATION = T.totalFrames;
const LEAD = T.events.filter((e) => e.instrument === "lead");
const PULSES = T.events.filter((e) => e.instrument === "pulse");
const BOLTS = T.events.filter((e) => e.instrument === "bass");
const PADS = T.events.filter((e) => e.instrument === "pad") as (Ev & { velocity: number })[];
const PUFFS = T.events.filter((e) => e.instrument === "hats");

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerpCol = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t));
/** Decaying bump that peaks on the event frame. */
const bump = (f: number, at: number, fall = 2.5) => { const k = f - at; return k < -1 ? 0 : k <= 0 ? 1 + k : Math.exp(-k / fall); };
// where each of cylinder 1's blobs sits in its chamber: x offset, height fraction, z
const HOME: [number, number, number][] = [[-2.6, 0.3, 0.6], [2.4, 0.68, -0.8], [-0.6, 0.72, 1.4], [1.2, 0.28, -0.2]];

let S: EngineScene | null = null;
const proj = new THREE.Vector3();

/** Stroke state of cylinder i at frame f: stroke index, frames since it started, frames left. */
function strokeState(f: number, i: number) {
  const s = T.frames[f].s - T.off[i];
  const ds = (f + 1 < DURATION ? T.frames[f + 1].s : T.frames[f].s + (T.frames[f].s - T.frames[f - 1].s)) - T.frames[f].s;
  const k = Math.floor(s + 1e-6);
  const p = s - k;
  return { st: (((k % 4) + 4) % 4), th: Math.PI * s, elapsed: p / ds, left: (1 - p) / ds };
}

function render3D(f: number) {
  S ??= buildScene(W, H);
  const fr = T.frames[f];
  let fireGlow = 0;
  S.cyls.forEach((c, i) => {
    const { st, th, elapsed, left } = strokeState(f, i);
    const cx = CYL_X(i);
    const py = pinY(th);
    c.piston.position.y = py + PIN_TO_TOP - PISTON_H / 2;
    c.wheel.rotation.z = -th;
    const pin = new THREE.Vector3(cx + CRANK_R * Math.sin(th), CRANK_R * Math.cos(th), 0.2);
    c.pin.position.copy(pin);
    setTube(c.rod, pin, new THREE.Vector3(cx, py, 0.2));
    const lift = (on: boolean) => (on && left > 0.5 ? Math.min(1, (elapsed + 1) / 2) : 0) * VALVE_LIFT;
    c.intake.position.y = HEAD_Y - lift(st === 2);
    c.exhaust.position.y = HEAD_Y - lift(st === 1);
    const spark = st === 0 && elapsed < 3 ? 1 - elapsed / 3 : 0;
    c.spark.visible = spark > 0 && (fr.open || i === 0);
    c.spark.scale.setScalar(0.6 + spark);
    c.plugTip.emissiveIntensity = 2 * spark;
    c.cover.visible = i > 0 && !fr.open;
    const shown = i === 0 || fr.open; // a closed cylinder's parts stay behind its cover
    for (const o of [c.piston, c.rod, c.wheel, c.pin, c.intake, c.exhaust, c.top]) o.visible = shown;
    if (i === 0) { // the pulley bolt at the pointer lights on its bass note
      let fl = 0;
      for (const e of BOLTS) fl = Math.max(fl, bump(f, e.frame, 2));
      const m = (((Math.round(th / (Math.PI / 4))) % 8) + 8) % 8;
      c.boltMats.forEach((bm, k) => { bm.emissiveIntensity = k === m ? 0.4 + 1.4 * fl : 0.1; });
      // the stacks glow hot (the held pad), hotter with four cylinders
      const pad = [...PADS].reverse().find((e) => e.frame <= f);
      c.stackMat.emissiveIntensity = pad ? (pad.velocity - 0.45) * 1.6 : 0.3;
    }
    // cylinders 2-4: the chamber fills with one colour per stroke
    const top = py + PIN_TO_TOP, h = Math.max(0.4, HEAD_Y - top);
    c.gas.visible = i > 0 && fr.open;
    c.gas.position.y = top + h / 2;
    c.gas.scale.y = h - 0.2;
    const p = clamp01(elapsed / (elapsed + left));
    const [col, inten] =
      st === 0 ? [lerpCol(C["fee761"], C["a22633"], p * 1.3), 1.6 - p] :
      st === 1 ? [lerpCol(C["8b9bb4"], C["3a4466"], p), 0.5 * (1 - p)] :
      st === 2 ? [new THREE.Color(C["0099db"]), 0.2 + 0.6 * p] : [lerpCol(C["0099db"], C["fee761"], p), 0.8 + 0.4 * p];
    c.gasMat.color.copy(col);
    c.gasMat.emissive.copy(col);
    c.gasMat.emissiveIntensity = inten;
    if (i === 0 && st === 0) fireGlow = 1 - p;
  });

  // cylinder 1's gas: four blobs
  const { st, elapsed, left, th } = strokeState(f, 0);
  const f0 = Math.round(f - elapsed), f1 = Math.round(f + left);
  const inStroke = (e: Ev) => e.cyl === 0 && e.frame >= f0 - 1 && e.frame < f1 - 1;
  const cx = CYL_X(0), top = pinY(th) + PIN_TO_TOP, h = HEAD_Y - top;
  const squash = Math.max(0.5, Math.min(1, h / 6));
  const ins = LEAD.filter((e) => e.action === "blob-in" && inStroke(e));
  const outs = LEAD.filter((e) => e.action === "blob-out" && inStroke(e));
  const sq = LEAD.filter((e) => e.action === "squeeze" && inStroke(e));
  const sqDone = sq.filter((e) => e.frame <= f).length / Math.max(1, sq.length);
  let pulse = 0;
  for (const e of PULSES) if (e.cyl === 0) pulse = Math.max(pulse, bump(f, e.frame));
  for (const e of sq) pulse = Math.max(pulse, 0.6 * bump(f, e.frame, 1.5));
  S.blobs.forEach((b, j) => {
    const m = S!.blobMats[j];
    const [hx, hv, hz] = HOME[j];
    const home = new THREE.Vector3(cx + hx * (st === 0 ? 1.3 : 1), top + hv * h, hz);
    b.visible = true;
    b.position.copy(home);
    let scale = squash;
    let col = new THREE.Color(C["2ce8f5"]), em = 0.35;
    if (st === 2) { // PULL: each blob pops in through the intake valve on its note
      const e = ins[Math.floor((j * ins.length) / N_BLOBS)];
      const t = e ? (f - (e.frame - 2)) / 5 : 1;
      b.visible = t >= 0;
      b.position.lerpVectors(new THREE.Vector3(cx - VALVE_DX, HEAD_Y + 1, 0.4), home, ease(clamp01(t)));
    } else if (st === 3) { // SQUEEZE: packed tighter, blue -> yellow a step per 16th
      col = new THREE.Color(sqDone < 0.5 ? C["feae34"] : C["fee761"]); // turns yellow as the intake shuts, brighter per 16th
      em = 0.2 + 0.6 * sqDone;
      scale *= 1 + 0.25 * pulse;
    } else if (st === 0) { // BOOM: a fireball, pulsing as it shoves the piston down
      const p = clamp01(elapsed / (elapsed + left));
      col = p < 0.15 ? new THREE.Color(C["fee761"]) : lerpCol(C["f77622"], C["a22633"], (p - 0.15) * 1.2);
      em = 1.8 - 1.2 * p;
      scale = 1.45 * (1 + 0.3 * pulse);
    } else { // PUSH: grey smoke, each blob out through the exhaust valve and up the stack on its note
      col = new THREE.Color(C["8b9bb4"]);
      em = 0.3;
      const e = outs[Math.floor((j * outs.length) / N_BLOBS)];
      if (e) {
        const valve = new THREE.Vector3(cx + VALVE_DX, HEAD_Y + 1, 0.4);
        if (f >= e.frame) {
          const t = (f - e.frame) / 3;
          b.visible = t < 1;
          b.position.lerpVectors(valve, STACK_END(0), clamp01(t));
        } else b.position.lerpVectors(home, valve, ease(clamp01((f - (e.frame - 3)) / 3)));
      }
    }
    b.scale.setScalar(scale);
    m.color.copy(col);
    m.emissive.copy(col);
    m.emissiveIntensity = em;
  });
  S.fire.intensity = 140 * fireGlow * (1 + 0.4 * pulse);
  // the block heats through the climb and glows red at redline
  S.blockM.emissiveIntensity = 0.7 * fr.heat;
  S.coverM.emissiveIntensity = 0.7 * fr.heat;
  S.cutM.emissiveIntensity = 0.45 * fr.heat;

  // smoke puffs at the exhaust stacks
  const live = PUFFS.filter((e) => f - e.frame >= -1 && f - e.frame < 10 && (fr.open || e.cyl === 0));
  S.puffs.forEach((p, k) => {
    const e = live[k];
    p.visible = !!e;
    if (!e) return;
    const t = f - e.frame;
    const m = S!.puffMats[k];
    if (e.action === "flame") { // redline: a flame shoots out of the stack, yellow -> orange -> red
      // a tall tongue of fire standing on the stack's mouth, shrinking as it burns out
      const k = t < 1 ? 0.7 + 0.3 * (t + 1) : Math.max(0, 1 - (t - 1) / 7);
      p.position.copy(STACK_END(e.cyl!)).add(new THREE.Vector3(0.6, 1.5 + 4.2 * k, 0));
      p.scale.set(2.0 * k, 5.0 * k, 2.0 * k);
      const col = t < 2 ? C["fee761"] : t < 5 ? C["f77622"] : C["e43b44"];
      m.color.set(col);
      m.emissive.set(col);
      m.emissiveIntensity = 1.6;
    } else {
      p.position.copy(STACK_END(e.cyl!)).add(new THREE.Vector3(0.3 * t, 1 + 0.9 * t, 0));
      p.scale.setScalar(t < 2 ? 0.6 + 0.5 * (t + 1) : 1.6 * (1 - (t - 2) / 9));
      p.scale.y = p.scale.x;
      m.color.set(C["8b9bb4"]);
      m.emissive.set(C["5a6988"]);
      m.emissiveIntensity = 0.4;
    }
  });

  const [dist, tilt, tx, ty, yaw] = fr.cam;
  S.camera.position.set(tx + Math.sin(yaw) * dist * Math.cos(tilt), ty + Math.sin(tilt) * dist, Math.cos(yaw) * dist * Math.cos(tilt));
  S.camera.lookAt(tx, ty, 0);
  S.camera.updateMatrixWorld();
  S.renderer.render(S.scene, S.camera);
  return fr;
}

function toScreen(x: number, y: number, z: number) {
  proj.set(x, y, z).project(S!.camera);
  return { x: ((proj.x + 1) / 2) * W, y: ((1 - proj.y) / 2) * H };
}

/** A crisp pixel arrow from a to b: a 3 px shaft and a filled head. */
function arrow(ov: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, col: string) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ux = dx / len, uy = dy / len;
  ov.fillStyle = C["181425"];
  for (let t = 0; t <= len - 6; t += 1) ov.fillRect(Math.round(a.x + ux * t) - 3, Math.round(a.y + uy * t) - 3, 7, 7);
  ov.fillStyle = col;
  for (let t = 0; t <= len - 6; t += 1) ov.fillRect(Math.round(a.x + ux * t) - 2, Math.round(a.y + uy * t) - 2, 5, 5);
  const hx = b.x, hy = b.y, bx = b.x - ux * 12, by = b.y - uy * 12;
  for (const [w, c] of [[11, C["181425"]], [8, col]] as [number, string][]) {
    ov.fillStyle = c;
    ov.beginPath();
    ov.moveTo(hx + ux * (w - 6), hy + uy * (w - 6));
    ov.lineTo(bx - uy * w, by + ux * w);
    ov.lineTo(bx + uy * w, by - ux * w);
    ov.closePath();
    ov.fill();
  }
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = render3D(f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(S!.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel } = pixelKit(ov);
  // HUD: title + two readouts
  const top = cover ? 86 : 30;
  panel(M, top, W - 2 * M, 34, C["c0cbdc"]);
  text("INSIDE YOUR ENGINE", W / 2, top + 10, "p16", C["fee761"], "c", C["be4a2f"]);
  panel(M, top + 40, W - 2 * M, 50);
  const red = fr.sec === "drop";
  text(red ? "RPM  REDLINE" : "RPM", M + 10, top + 46, "s16", red ? C["e43b44"] : C["8b9bb4"]);
  text(fr.rpm.toLocaleString("en-US"), M + 10, top + 64, "p16", red ? C["e43b44"] : C["ffffff"], "l", C["181425"]);
  text("SLOW-MO", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
  text(`${Math.round(T.slowmo)}x`, W - M - 10, top + 64, "p16", C["fee761"], "r");

  if (!fr.open && !cover) {
    // no words: arrows show what moves. Blue air + fuel into the intake, grey smoke out of the stack, the fire
    // pushing the piston down, the piston squeezing the charge up.
    const { st, th, elapsed } = strokeState(f, 0);
    const cx = CYL_X(0), top = pinY(th) + PIN_TO_TOP;
    const grow = Math.min(1, (elapsed + 1) / 3);
    const arrows: [number, number, number, number, string][] = [
      [top - 1, top - 9, cx - 9.5, cx - 9.5, C["f77622"]], // BOOM: down
      [23, 29.5, cx + 9.5, cx + 13.5, C["c0cbdc"]], // PUSH: up and out of the stack
      [31, 24, cx - 13.5, cx - 9, C["2ce8f5"]], // PULL: down the intake
      [top - 9, top - 1, cx - 9.5, cx - 9.5, C["fee761"]], // SQUEEZE: up
    ];
    const [y0, y1, x0, x1, col] = arrows[st];
    const a = toScreen(x0, y0, 1), b0 = toScreen(x1, y1, 1);
    const b = { x: a.x + (b0.x - a.x) * grow, y: a.y + (b0.y - a.y) * grow };
    arrow(ov, a, b, col);
  } else if (!cover) {
    // the cylinder numbers; each lights as it fires. Cylinder 1 (the melody) wears a yellow mark.
    for (let i = 0; i < 4; i++) {
      const p = toScreen(CYL_X(i), 33, 0);
      const lit = fr.fired === i && fr.firedAge < Math.min(9, T.framesPerBeat * 0.25 * 4);
      panel(p.x - 11, p.y - 11, 22, 22, i === 0 ? C["fee761"] : lit ? C["f77622"] : C["5a6988"], lit ? C["be4a2f"] : C["181425"]);
      text(String(i + 1), p.x, p.y - 7, "p16", C["ffffff"], "c");
    }
    // the firing order, while it is slow enough to follow (bars 5-8)
    if (fr.sec === "four") {
      const y = 452;
      panel(M, y, W - 2 * M, 52, C["c0cbdc"]);
      text("4 CYLINDERS TAKE TURNS", W / 2, y + 10, "s16", C["ffffff"], "c");
      const order = [1, 3, 4, 2], x0 = W / 2 - 3 * 18;
      order.forEach((n, k) => text(String(n), x0 + k * 36, y + 30, "p16", fr.fired === n - 1 && fr.firedAge < 9 ? C["f77622"] : C["5a6988"], "c"));
    }
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const FourStrokeVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("four-stroke/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const FourStroke = () => (
  <Composition id="FourStroke" component={FourStrokeVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the drop at redline, flames out of the stacks. */
export const FourStrokeCover = () => (
  <Still id="FourStrokeCover" component={FourStrokeVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 660 }} />
);
