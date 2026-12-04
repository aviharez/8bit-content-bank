import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { buildScene, ComboScene, LEG_R, LIFT_OPEN, notchNear, notchTheta, WHEEL_H, WHEEL_R, WHEEL_X, WINDOW, wheelY } from "./scene";
import timeline from "../../../public/combo-lock/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/combo-lock/timeline.json (sims/combo-lock.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type Frame = {
  d: number[]; active: number; tug: number; jolt: number; open: number; opened: number; lid: number; cut: boolean;
  lugs: string; lugGlow: number[]; set: number; known: number[]; line: number; chest: number; burst: number; red: number; cam: number[];
};
type TL = { fps: number; framesPerBeat: number; totalFrames: number; code: number[]; frames: Frame[] };
const T = timeline as unknown as TL;
const FPS = T.fps, BAR = 4 * T.framesPerBeat, DURATION = T.totalFrames, CODE = T.code;
const mod10 = (x: number) => ((Math.round(x) % 10) + 10) % 10;
const LINE_COL = [C["5a6988"], C["8b9bb4"], C["fee761"], C["feae34"], C["63c74d"]]; // glow by the number of dials set

let S: ComboScene | null = null;
const proj = new THREE.Vector3();

function render3D(f: number) {
  S ??= buildScene(W, H);
  const fr = T.frames[f];
  const { lock, bodyFull, bodyCut, wheels, shackle, lugMats, lid, glow, gold, coins } = S;
  bodyFull.visible = !fr.cut;
  bodyCut.visible = fr.cut;

  // the body hangs still (a CLUNK jolts it); the shackle jerks up on a tug, and when it opens it springs up one wheel
  // pitch, its lugs passing up through the lined-up notches and its short leg out of the body
  lock.position.set(0, -0.35 * fr.jolt, 0);
  shackle.position.set(0, fr.tug + fr.open * LIFT_OPEN, 0);

  wheels.forEach((w, i) => {
    const d = fr.d[i];
    w.group.rotation.y = (-d * 2 * Math.PI) / 10;
    w.full.visible = !fr.cut;
    w.half.visible = fr.cut;
    w.half.rotation.y = -w.group.rotation.y; // the cut half stays put
    const th = notchTheta(d, CODE[i]);
    w.slices.forEach((s, k) => { s.visible = !notchNear(th, Math.PI / 2 + ((k + 0.5) * Math.PI) / w.slices.length); });
    w.cutL.visible = !(w.slotL.visible = notchNear(th, (3 * Math.PI) / 2));
    w.cutR.visible = !(w.slotR.visible = notchNear(th, Math.PI / 2));
  });
  fr.lugs.split("").forEach((s, i) => {
    lugMats[i].emissive.set(s === "r" ? C["ff0044"] : C["63c74d"]);
    lugMats[i].emissiveIntensity = s === "g" ? 0.55 + 0.9 * fr.lugGlow[i] : s === "r" ? 0.5 + 0.9 * fr.red : 0;
  });

  lid.rotation.x = -fr.lid * 1.75;
  (glow.material as THREE.MeshStandardMaterial).emissiveIntensity = fr.lid * (1.0 + 0.8 * fr.chest);
  gold.intensity = fr.lid * (160 + 140 * fr.chest);
  coins.forEach((c, k) => {
    // a burst of coins on every drop downbeat: thrown up out of the chest and over the lock, towards the camera
    const t = (f - fr.burst) / FPS;
    const a = k * 2.399;
    const y = 20 + (26 + (k % 5) * 5) * t - 38 * t * t;
    c.visible = fr.burst >= 0 && fr.lid > 0.5 && y > -16;
    c.position.set(Math.cos(a) * (4 + 14 * t) * 1.4, y, -12 + (10 + (k % 3) * 7) * t * 2);
    c.rotation.set(k * 0.7 + t * 9, k * 1.3, k * 0.4 + t * 5);
  });

  const [dist, tilt, tx, ty, sway] = fr.cam;
  S.camera.position.set(tx + Math.sin(sway) * dist * Math.cos(tilt), ty + Math.sin(tilt) * dist, Math.cos(sway) * dist * Math.cos(tilt));
  S.camera.lookAt(tx, ty, 0);
  S.camera.updateMatrixWorld();
  S.renderer.render(S.scene, S.camera);
  return fr;
}

function toScreen(x: number, y: number, z: number) {
  proj.set(x, y, z).project(S!.camera);
  return { x: ((proj.x + 1) / 2) * W, y: ((1 - proj.y) / 2) * H };
}

// ---------------------------------------------------------------- captions: only what is needed to follow it
function captionAt(f: number): [string, string] | null {
  const bar = Math.floor(f / BAR);
  if (bar >= 4 && bar < 6) return ["4 NOTCHES INSIDE", "ALL MUST LINE UP"];
  if (bar >= 6 && bar < 8) return ["ONE NOTCH OFF", "AND IT STAYS LOCKED"];
  if (bar >= 8 && bar < 12) return ["PULL AND TURN", "TILL A NOTCH CATCHES"];
  if (bar >= 12 && bar < 14) return ["CRACKED!", CODE.join(" ")];
  return null;
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = render3D(f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(S!.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { rect, text, panel, measure } = pixelKit(ov);
  const dy = -0.35 * fr.jolt;
  const lineCol = fr.red > 0 ? C["ff0044"] : LINE_COL[Math.max(0, fr.line)]; // a blocked try flashes it red

  if (fr.cut && !cover) {
    // each wheel's digit, crisp, just right of the wheel (the rim's own digits are cut away); the turning wheel is
    // outlined in yellow: it is the melody
    fr.d.forEach((d, i) => {
      const p = toScreen(WHEEL_X + WHEEL_R + 0.2, wheelY(i) + dy, 0);
      const l = fr.lugs[i];
      const col = l === "g" ? C["63c74d"] : l === "r" ? C["ff0044"] : C["8b9bb4"];
      if (i === fr.active) panel(p.x + 2, p.y - 13, 26, 26, C["fee761"], C["fee761"]);
      panel(p.x + 4, p.y - 11, 22, 22, col);
      text(String(mod10(d)), p.x + 15, p.y - 8, "p16", C["ffffff"], "c");
    });
    // the notch line: where every notch must sit for the shackle to pass; green beside a green lug
    const top = toScreen(WHEEL_X - LEG_R - 0.9, wheelY(0) + WHEEL_H / 2 + 0.2 + dy, 0.8);
    const bot = toScreen(WHEEL_X - LEG_R - 0.9, wheelY(3) - WHEEL_H / 2 - 0.2 + dy, 0.8);
    const n = Math.ceil(Math.hypot(bot.x - top.x, bot.y - top.y) / 2);
    for (let k = 0; k < n; k++) {
      if ((k >> 1) % 2 && fr.line < 4) continue;
      const t = k / n, x = top.x + (bot.x - top.x) * t, y = top.y + (bot.y - top.y) * t;
      const wi = Math.min(3, Math.floor(t * 4));
      rect(x - 1, y, fr.line >= 3 ? 2 : 1, 2, fr.lugs[wi] === "g" ? C["63c74d"] : lineCol);
    }
  } else if (!fr.cut) {
    // the code window on the lock's face glows brighter with every dial on its digit; a marker on the turning wheel
    const ys = [wheelY(0) + WHEEL_H / 2 + 0.3, wheelY(3) - WHEEL_H / 2 - 0.3];
    const a = toScreen(WHEEL_X - WINDOW.half - 0.15, ys[0] + dy, WINDOW.z), b = toScreen(WHEEL_X + WINDOW.half + 0.15, ys[1] + dy, WINDOW.z);
    const x0 = Math.round(Math.min(a.x, b.x)) - 1, x1 = Math.round(Math.max(a.x, b.x)) + 1, y0 = Math.round(a.y) - 1, y1 = Math.round(b.y) + 1;
    rect(x0, y0, x1 - x0, 1, lineCol); rect(x0, y1, x1 - x0, 1, lineCol);
    rect(x0, y0, 1, y1 - y0, lineCol); rect(x1, y0, 1, y1 - y0 + 1, lineCol);
    const p = toScreen(WHEEL_X + WINDOW.half + 0.2, wheelY(fr.active) + dy, WINDOW.z);
    for (let k = 0; k < 5; k++) rect(x1 + 3 + k, p.y - (4 - k), 1, 2 * (4 - k) + 1, C["fee761"]); // a small arrow, pointing left
  }

  // HUD: title + two readouts
  const top = cover ? 86 : 30;
  panel(M, top, W - 2 * M, 34, C["c0cbdc"]);
  text("CRACK THE CODE", W / 2, top + 10, "p16", C["fee761"], "c", C["be4a2f"]);
  panel(M, top + 40, W - 2 * M, 50);
  if (fr.opened > 0 && !cover) { // the speed-crack: how many times it has been opened
    text("OPENED", M + 10, top + 46, "s16", C["8b9bb4"]);
    text(`x${fr.opened}`, M + 10, top + 64, "p16", fr.open > 0 ? C["63c74d"] : C["fee761"], "l", C["181425"]);
  } else {
    text("DIALS SET", M + 10, top + 46, "s16", C["8b9bb4"]);
    const setCol = fr.red > 0 ? C["ff0044"] : fr.set === 4 ? C["63c74d"] : C["fee761"];
    text(`${fr.set}/4`, M + 10, top + 64, "p16", setCol, "l", C["181425"]);
  }
  text("CODE", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
  const code = CODE.map((c, i) => (fr.known[i] && !cover ? String(c) : "?")).join(" "); // the cover never gives the code away
  text(code, W - M - 10, top + 64, "p16", fr.known.every(Boolean) && !cover ? C["63c74d"] : C["ffffff"], "r");

  const cap = captionAt(f);
  if (cap && !cover) {
    const [l1, l2] = cap;
    const font = measure(l1, "p16") <= W - 2 * M - 20 ? "p16" : "s16";
    const w = Math.min(W - 2 * M, Math.max(measure(l1, font), measure(l2, "s16")) + 28);
    const y = Math.floor(f / BAR) >= 12 && Math.floor(f / BAR) < 18 ? 150 : 446; // the drop's headline sits in the chest's glow, clear of the wheels
    panel(W / 2 - w / 2, y, w, 52, C["c0cbdc"]);
    text(l1, W / 2, y + 10, font, C["ffffff"], "c");
    text(l2, W / 2, y + 30, "s16", C["fee761"], "c");
  }
  if (cover) {
    const cw = Math.max(measure("CRACKED!", "p16"), measure("CAN YOU HEAR THE CODE?", "s16")) + 28;
    panel(W / 2 - cw / 2, 470, cw, 52, C["c0cbdc"]);
    text("CRACKED!", W / 2, 480, "p16", C["ffffff"], "c");
    text("CAN YOU HEAR THE CODE?", W / 2, 500, "s16", C["fee761"], "c");
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const ComboLockVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("combo-lock/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const ComboLock = () => (
  <Composition id="ComboLock" component={ComboLockVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the drop, lid open, coins in the air, all four dials green; the code stays hidden. */
export const ComboLockCover = () => (
  <Still id="ComboLockCover" component={ComboLockVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 12 * BAR + 6 }} />
);
