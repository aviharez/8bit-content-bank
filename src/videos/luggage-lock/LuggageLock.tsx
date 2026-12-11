import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { applyPose, buildScene, Cam, LuggageScene } from "./scene";
import timeline from "../../../public/luggage-lock/timeline.json";

// Low-res frame 360x640, shown at exactly 3x -> 1080x1920. The scene is a pure function of the frame: everything it
// draws is read from public/luggage-lock/timeline.json (sims/luggage-lock.ts), which the music is composed from too.
const W = 360, H = 640, SCALE = 3, M = 28;
type Frame = {
  digits: number[]; teeth: string; press: number; gone: number; blocked: number; bounce: number; tremble: number; screws: number[];
  explode: number; plateOff: number; cut: number; spread: number; zip: number; out: number; swing: number; lid: number; lidShake: number;
  clothes: number[]; red: number; ding: number; beacon: number; led: number; marker: number; sign: number;
  cam: { a: string; b: string; t: number }; lastTry: string; tried: number; greens: number; open: number;
};
type TL = { fps: number; framesPerBeat: number; totalFrames: number; code: number[]; frames: Frame[] };
const T = timeline as unknown as TL;
const FPS = T.fps, BAR = 4 * T.framesPerBeat, DURATION = T.totalFrames, CODE = T.code;

// camera shots: "world" in the hall, "lock" in the lock's own frame (x along the wheels, y up, z out of the panel)
const SHOTS: Record<string, Cam> = {
  wide: { space: "world", pos: [40, 62, 160], target: [2, 22, 0] },
  lock: { space: "lock", pos: [3, 6, 42], target: [0, 1, 0] },
  apart: { space: "lock", pos: [2, 6, 50], target: [0, 1.5, 1] },
  mech: { space: "lock", pos: [2, 10, 36], target: [0.3, 0.3, 0] },
  case: { space: "world", pos: [22, 72, 150], target: [-6, 12, 6] },
};

let S: LuggageScene | null = null;

function render3D(f: number) {
  S ??= buildScene(W, H);
  const fr = T.frames[f];
  applyPose(S, {
    digits: fr.digits, code: CODE, explode: fr.explode, plate: fr.plateOff, gone: fr.gone, cut: fr.cut, spread: fr.spread,
    screws: fr.screws, press: fr.press, bounce: fr.bounce, tremble: fr.tremble, open: fr.out, swing: fr.swing, zip: fr.zip,
    lid: fr.lid, lidShake: fr.lidShake, clothes: fr.clothes, teeth: fr.teeth.split("") as ("r" | "g")[], red: Math.max(fr.red, fr.blocked),
    lights: { beacon: fr.beacon, led: fr.led, marker: fr.marker, sign: fr.sign },
    cam: { from: SHOTS[fr.cam.a], to: SHOTS[fr.cam.b], t: fr.cam.t },
  });
  S.renderer.render(S.scene, S.camera);
  return fr;
}

// ---------------------------------------------------------------- captions: only what is needed to follow it
function captionAt(f: number): [string, string] | null {
  const bar = Math.floor(f / BAR);
  if (bar >= 4 && bar < 6) return ["EACH WHEEL HAS", "ONE NOTCH"];
  if (bar >= 6 && bar < 8) return ["ALL 4 NOTCHES UP", "OR THE BAR CAN'T DROP"];
  if (f >= 17 * BAR && f < 19 * BAR) return ["COMMENT YOUR", "4-DIGIT CODE"]; // bars 18-19, off before the loop
  return null;
}

function drawFrame(ctx: CanvasRenderingContext2D, ov: CanvasRenderingContext2D, f: number, cover = false) {
  const fr = render3D(f);
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(S!.renderer.domElement, 0, 0);
  ctx.putImageData(quantize(ctx.getImageData(0, 0, W, H), 34, false), 0, 0);

  ov.clearRect(0, 0, W, H);
  const { text, panel, measure } = pixelKit(ov);
  const top = cover ? 86 : 30;
  panel(M, top, W - 2 * M, 34, C["c0cbdc"]);
  text("WHAT'S INSIDE?", W / 2, top + 10, "p16", C["fee761"], "c", C["be4a2f"]);
  if (!cover) {
    panel(M, top + 40, W - 2 * M, 50);
    if (fr.open) {
      text("CODE", M + 10, top + 46, "s16", C["8b9bb4"]);
      text(`${CODE.join("")} OK`, M + 10, top + 64, "p16", C["63c74d"], "l", C["181425"]);
    } else {
      text("LAST TRY", M + 10, top + 46, "s16", C["8b9bb4"]);
      text(fr.lastTry && f < 74 * T.framesPerBeat ? `${fr.lastTry} X` : "----", M + 10, top + 64, "p16", fr.red > 0 ? C["ff0044"] : C["ffffff"], "l", C["181425"]);
    }
    text("LINED UP", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
    const g = fr.open ? 4 : fr.greens;
    text(`${g}/4`, W - M - 10, top + 64, "p16", g === 4 ? C["63c74d"] : fr.ding > 0 ? C["ffffff"] : C["fee761"], "r");
  }
  const cap = cover ? (["COMMENT YOUR", "4-DIGIT CODE"] as [string, string]) : captionAt(f);
  if (cap) {
    const [l1, l2] = cap;
    const w = Math.min(W - 2 * M, Math.max(measure(l1, "p16"), measure(l2, "p16")) + 28);
    const y = cover ? 470 : 446;
    panel(W / 2 - w / 2, y, w, 52, C["c0cbdc"]);
    text(l1, W / 2, y + 10, "p16", C["ffffff"], "c");
    text(l2, W / 2, y + 30, "p16", C["fee761"], "c");
  }
  text("@squarewavelab", W / 2, 586, "s16", C["5a6988"], "c");
  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const LuggageLockVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      {coverFrame === undefined ? <Audio src={staticFile("luggage-lock/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const LuggageLock = () => (
  <Composition id="LuggageLock" component={LuggageLockVideo} durationInFrames={DURATION} fps={FPS} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): the lid burst open, clothes in the air; the code is not shown. */
export const LuggageLockCover = () => (
  <Still id="LuggageLockCover" component={LuggageLockVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 16 * BAR + 44 }} />
);
