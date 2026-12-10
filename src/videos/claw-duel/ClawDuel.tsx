import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { buildScene, ClawScene, PrizeDef, poseClaw, Side, SIDE } from "./scene";
import timeline from "../../../public/claw-duel/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/claw-duel/timeline.json (sims/claw-duel.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type ClawF = { u: number; z: number; hang: number; open: number; lamp: number; dim: number };
type Frame = {
  claws: Record<Side, ClawF>; prizes: number[][]; score: Record<Side, number>; lampFlash: Record<Side, number>;
  flap: Record<Side, number>; kick: number; chaser: number; glow: number; chord: string; flood: number; sub: string; cam: number[];
};
type TL = { fps: number; totalFrames: number; prizes: PrizeDef[]; frames: Frame[] };
const T = timeline as unknown as TL;
const FPS = T.fps, DURATION = T.totalFrames;
const SIDES: Side[] = ["red", "blue"];
const TINT: Record<string, string> = { "C#m": C["ffffff"], A: C["ead4aa"], "F#m": C["f6757a"] }; // the glass glows with the chord

let S: ClawScene | null = null;

function render3D(f: number) {
  S ??= buildScene(W, H, T.prizes);
  const fr = T.frames[f];
  for (const s of SIDES) {
    const c = fr.claws[s], dim = c.dim;
    poseClaw(S.claws[s], s, SIDE[s] * c.u, c.z, c.hang, c.open);
    (S.claws[s].lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.3 + 1.3 * c.lamp) * dim;
    S.inner[s].intensity = 65 * (0.75 + 0.5 * fr.glow) * dim;
    S.inner[s].color.set(TINT[fr.chord]);
    S.roof[s].emissive.set(TINT[fr.chord]);
    S.roof[s].emissiveIntensity = (0.35 + 0.8 * fr.glow) * dim;
    S.edge[s].emissiveIntensity = (0.45 + 1.3 * fr.kick) * dim;
    S.marquee[s].emissiveIntensity = s === "red" ? 0.9 * fr.flood + 0.6 * Math.max(0, fr.glow - 0.6) : 0.3 * Math.max(0, fr.glow - 0.6) * dim;
    S.bulbs[s].forEach((m, k) => {
      const on = k < fr.score[s];
      m.color.set(on ? C["fee761"] : C["5a6988"]);
      m.emissiveIntensity = on ? 1.0 + 1.2 * fr.lampFlash[s] : 0;
    });
    S.chaser[s].forEach((m, k) => { m.emissiveIntensity = k === fr.chaser % 8 ? 1.4 * dim : 0.05; });
    S.flap[s].rotation.x = -0.9 * fr.flap[s];
  }
  S.prizes.forEach((p, k) => {
    const [x, y, z, ry, vis] = fr.prizes[k];
    p.position.set(x, y, z);
    p.rotation.set(0, ry, 0);
    p.visible = vis > 0;
  });
  const [dist, tilt, tx, ty, sway] = fr.cam;
  S.camera.position.set(tx + Math.sin(sway) * dist * Math.cos(tilt), ty + Math.sin(tilt) * dist, Math.cos(sway) * dist * Math.cos(tilt));
  S.camera.lookAt(tx, ty, 0);
  S.camera.updateMatrixWorld();
  S.renderer.render(S.scene, S.camera);
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover: boolean) {
  render3D(f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(S!.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  const fr = T.frames[f];
  ov.clearRect(0, 0, W, H);
  const { text, panel } = pixelKit(ov);
  if (cover) {
    // the cover: key text inside the centre 3:4 crop (y 80-560 at base size)
    panel(M, 92, W - 2 * M, 88, C["c0cbdc"]);
    text("CLAW DUEL", W / 2, 104, "p32", C["fee761"], "c", C["181425"]);
    text("RED", W / 2 - 66, 146, "p24", C["e43b44"], "c", C["181425"]);
    text("vs", W / 2, 150, "p16", C["c0cbdc"], "c", C["181425"]);
    text("BLUE", W / 2 + 70, 146, "p24", C["0099db"], "c", C["181425"]);
  } else {
    const top = 30;
    panel(M, top, W - 2 * M, 58, C["c0cbdc"]);
    const flash = (s: Side) => (fr.lampFlash[s] > 0.4 ? C["fee761"] : s === "red" ? C["e43b44"] : C["0099db"]);
    text("RED", M + 10, top + 10, "p24", C["e43b44"], "l", C["181425"]);
    text("BLUE", W - M - 8, top + 10, "p24", C["0099db"], "r", C["181425"]);
    text(`${fr.score.red}`, 138, top + 10, "p24", flash("red"), "c", C["181425"]);
    text("-", 168, top + 14, "p16", C["c0cbdc"], "c", C["181425"]);
    text(`${fr.score.blue}`, 198, top + 10, "p24", flash("blue"), "c", C["181425"]);
    const loud = fr.sub.startsWith("JACKPOT") || fr.sub.startsWith("RED") || fr.sub.startsWith("NEXT");
    text(fr.sub, W / 2, top + 38, "s16", loud ? C["fee761"] : C["c0cbdc"], "c");
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

const Frame3D: React.FC<{ frame: number; cover: boolean }> = ({ frame, cover }) => {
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
    drawFrame(canvasRef.current.getContext("2d", { willReadFrequently: true })!, overlayRef.current.getContext("2d", { willReadFrequently: true })!, frame, cover);
  }, [ready, frame, cover]);
  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }} />
    </AbsoluteFill>
  );
};

const Video: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Frame3D frame={Math.min(frame, DURATION - 1)} cover={false} />
      <Audio src={staticFile("claw-duel/track.wav")} />
    </AbsoluteFill>
  );
};
const Cover: React.FC = () => <Frame3D frame={706} cover />; // bar 15: red lifting the gold bear, camera on the red half

export const ClawDuelComp = () => (
  <Composition id="ClawDuel" component={Video} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);
export const ClawDuelCover = () => <Still id="ClawDuelCover" component={Cover} width={W * SCALE} height={H * SCALE} />;
