import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, buildScene, Cam, Kind, MECH, MECH_Z, Pose, project, railPoint, VendScene } from "./scene";
import timeline from "../../../public/vending-machine/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/vending-machine/timeline.json (sims/vending-machine.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type V3 = [number, number, number];
type Frame = {
  cam: { a: string; b: string; t: number }; plate: number; coin: { k: Kind; p: V3; spin: number } | null; lamps: string[];
  magnet: number; cradle: number; spiral: number; bags: { v: number; p: V3; r: V3 }[]; credit: number; labels: number[];
  result: string; resultOk: boolean; resultFlash: number; display: string; displayFlash: number; keyFlash: number; flap: number;
  lampFlash: number; header: number; leds: number; arrows: number; cash: number;
};
type TL = { fps: number; framesPerBeat: number; totalFrames: number; frames: Frame[] };
const T = timeline as unknown as TL;
const FPS = T.fps, FPB = T.framesPerBeat, DURATION = T.totalFrames;

const SHOTS: Record<string, Cam> = {
  wide: { pos: [44, 34, 100], target: [-1, 25, 2] },
  mech: { pos: [21, 29, 70], target: [9.2, 24.6, MECH_Z] },
  b4: { pos: [20, 46, 58], target: [4, 36.5, 5] },
  front: { pos: [30, 28, 80], target: [-1, 21, 6] },
  floor: { pos: [22, 14, 56], target: [-0.5, 8, 12] },
};

let S: VendScene | null = null;

function render3D(f: number) {
  S ??= buildScene(W, H);
  const fr = T.frames[f];
  const b = f / FPB;
  const part = b >= 8 && b < 12 ? Math.floor(b - 8) : -1;
  const pose: Pose = {
    cam: { from: SHOTS[fr.cam.a], to: SHOTS[fr.cam.b], t: fr.cam.t }, plate: fr.plate, piece: fr.coin, magnet: fr.magnet,
    lamps: fr.lamps, cradle: fr.cradle, spiral: fr.spiral, bags: fr.bags, flap: fr.flap, display: fr.display, displayFlash: fr.displayFlash,
    keyFlash: { B: b >= 49 && b < 49.5 ? fr.keyFlash : 0, 4: b >= 49.5 && b < 51 ? fr.keyFlash : 0 },
    header: fr.header, leds: fr.leds, arrows: fr.arrows, cash: fr.cash, partFlash: [0, 1, 2, 3].map((k) => (k === part ? fr.lampFlash : 0)),
  };
  applyPose(S, pose);
  S.renderer.render(S.scene, S.camera);
  return fr;
}

// labels pinned to the checker's parts (shown once each part has lit up, in the close-up)
const gp = railPoint(MECH.rail1, MECH.gapAt), mp = railPoint(MECH.rail2, MECH.magnetAt);
const LABELS: { t: string; at: V3; c: string; dx: number }[] = [
  { t: "SIZE", at: [gp[0] - 2.6, gp[1] + 1.2, MECH_Z], c: C["ffffff"], dx: -2 },
  { t: "MAGNET", at: [mp[0] + 1.6, mp[1] + 5.2, MECH_Z], c: C["ffffff"], dx: 0 },
  { t: "WEIGHT", at: [MECH.cradle[0] + 2.8, MECH.cradle[1] + 1.6, MECH_Z], c: C["ffffff"], dx: 0 },
  { t: "CASH", at: [MECH.cash[0], MECH.cash[1] - 2.6, MECH_Z + 1], c: C["63c74d"], dx: 0 },
];

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = render3D(f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(S!.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel, measure } = pixelKit(ov);
  const b = f / FPB;
  const top = cover ? 486 : 30; // cover: the title under the machine, inside the centre 3:4 crop (y 80-560), off the SNACKS header
  const won = b >= 56 && b < 72;
  panel(M, top, W - 2 * M, 34, C["c0cbdc"]);
  // the title flashes with the display's 2 FOR 1 on the beats of bar 18 (the display itself is out of the floor shot)
  const titleCol = won ? (fr.displayFlash > 0.3 ? C["ffffff"] : C["63c74d"]) : C["fee761"];
  text(won ? "2 FOR 1!" : "IT'S STUCK!", W / 2, top + 10, "p16", titleCol, "c", C["be4a2f"]);
  if (!cover) {
    panel(M, top + 40, W - 2 * M, 50);
    text("CREDIT", M + 10, top + 46, "s16", C["8b9bb4"]);
    text(`${fr.credit}/2`, M + 10, top + 64, "p16", fr.credit === 2 ? C["63c74d"] : C["fee761"], "l", C["181425"]);
    text("LAST COIN", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
    const shown = fr.result && b < 49 ? fr.result : "----";
    const col = !fr.result || b >= 49 ? C["ffffff"] : fr.resultFlash > 0 ? C["ffffff"] : fr.resultOk ? C["63c74d"] : C["ff0044"];
    text(shown, W - M - 10, top + 64, "p16", col, "r", C["181425"]);
  }
  // part labels, in the close-up of the checker
  if (!cover && fr.cam.a === "mech" && fr.cam.b === "mech") {
    fr.labels.forEach((on, k) => {
      if (!on) return;
      const L = LABELS[k];
      const [x, y] = project(S!, L.at, W, H);
      const w = measure(L.t, "s16") + 8;
      ov.fillStyle = C["181425"];
      ov.fillRect(x + L.dx - w / 2, y - 3, w, 18);
      text(L.t, x + L.dx, y, "s16", L.c, "c");
    });
  }
  // one caption, only for the rule
  if (!cover && b >= 16 && b < 24) {
    const [l1, l2] = ["PASS ALL 3", "OR IT COMES BACK"];
    const w = Math.min(W - 2 * M, Math.max(measure(l1, "p16"), measure(l2, "p16")) + 28);
    panel(W / 2 - w / 2, 446, w, 52, C["c0cbdc"]);
    text(l1, W / 2, 456, "p16", C["ffffff"], "c");
    text(l2, W / 2, 476, "p16", C["fee761"], "c");
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const VendingMachineVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("vending-machine/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const VendingMachine = () => (
  <Composition id="VendingMachine" component={VendingMachineVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the stuck bag hanging on B4, wide. */
export const VendingMachineCover = () => (
  <Still id="VendingMachineCover" component={VendingMachineVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 2 }} />
);
