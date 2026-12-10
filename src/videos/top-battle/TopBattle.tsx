import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import { buildScene, LAMPS, Top, TopScene } from "./scene";
import timeline from "../../../public/top-battle/timeline.json";

// Red vs Blue: Top Battle (v2). Low-res frame 360x640 shown at exactly 3x; everything is a pure function of the frame,
// drawn from public/top-battle/timeline.json (the same file the music is composed from): per-frame poses, blocks,
// meters and camera, every hit (sparks) and every note (lamps on the kick, floor rings on the bass, the band of the top
// that plays the hook, Red's victory ring on the glow).
const W = 360, H = 640, SCALE = 3, M = 28;
type St = { R: number[]; B: number[]; k: number[][]; m: number[]; cam: number[] };
type Ev = { beat: number; frame: number; kind: string; x: number; z: number; y: number; side?: string };
type Mus = { beat: number; frame: number; instrument: string; action: string; velocity: number; lamp?: number };
const SK = timeline as unknown as { framesPerBeat: number; totalFrames: number; ko: number; fall: number; stop: number; lift: number;
  state: St[]; hits: Ev[]; events: Mus[] };
const FPB = SK.framesPerBeat, DURATION = SK.totalFrames;
const of = (inst: string) => SK.events.filter((e) => e.instrument === inst);
const KICKS = of("kick"), BASS = of("bass"), NOTES = { R: of("red"), B: of("blue") }, GLOWS = of("glow");
/** frames since the newest event at or before f (looking back across the loop seam) */
function age(list: { frame: number }[], f: number): number {
  let best = 1e9;
  for (const e of list) { let a = f - e.frame; if (a < 0) a += DURATION; if (a < best) best = a; }
  return best;
}
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let S: TopScene | null = null;

function place(t: Top, p: number[]) {
  const [x, y, z, tx, tz, spin] = p;
  t.group.position.set(x, y, z);
  const mag = Math.hypot(tx, tz);
  if (mag < 1e-6) t.group.quaternion.identity();
  else t.group.quaternion.setFromAxisAngle(new THREE.Vector3(tz / mag, 0, -tx / mag), mag); // lean toward (tx, tz)
  t.spinner.rotation.y = spin;
}

function render3D(f: number) {
  S ??= buildScene(W, H);
  const st = SK.state[f];
  place(S.red, st.R);
  place(S.blue, st.B);
  // the hook: the waist band of the top that plays flashes in its own colour
  for (const side of ["R", "B"] as const) {
    const t = side === "R" ? S.red : S.blue, a = age(NOTES[side], f);
    t.paintMat.emissive.set(side === "R" ? C["e43b44"] : C["0099db"]);
    t.paintMat.emissiveIntensity = a < 5 ? 0.4 * (1 - a / 5) : 0;
  }
  // Red's victory ring (the held glow), re-struck brighter on each glow note
  S.red.glow.visible = st.R[8] > 0;
  S.red.glowMat.opacity = st.R[8] > 0 ? 0.55 + 0.45 * Math.exp(-age(GLOWS, f) / 6) : 0;
  S.blue.glow.visible = false;
  S.shield.visible = st.B[7] > 0;
  S.shieldMat.emissiveIntensity = 1.4;
  // kick: all 16 rim lamps flash; bass: the floor rings pulse in turn
  const ka = age(KICKS, f);
  S.lamps.forEach((m) => (m.emissiveIntensity = ka < 7 ? 1.8 * (1 - ka / 7) : 0));
  S.ringMats.forEach((m) => (m.emissiveIntensity = 0));
  for (const e of BASS) { let a = f - e.frame; if (a < 0) a += DURATION; if (a < 6) S.ringMats[e.lamp!].emissiveIntensity = Math.max(S.ringMats[e.lamp!].emissiveIntensity, 1.4 * (1 - a / 6)); }
  st.k.forEach((b, i) => {
    S!.blocks[i].visible = b[4] > 0;
    S!.blocks[i].position.set(b[0], b[1], b[2]);
    S!.blocks[i].rotation.set(b[3] * 0.7, b[3], b[3] * 0.3);
  });
  const bits: { x: number; y: number; z: number; c: string; s: number }[] = [];
  let light = 0;
  for (const e of SK.hits) {
    const age = f - e.frame;
    if (age < 0 || age > 10) continue;
    const big = e.kind === "dash" || e.kind === "blocked" || (e.kind === "wall" && e.beat === SK.ko + 1);
    const ground = e.kind === "land" || e.kind === "tap";
    if (!ground) light = Math.max(light, 1 - age / 9);
    const n = big ? 16 : ground ? 8 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash(e.frame + i) * 0.6;
      if (ground) {
        const r = 1.5 + age * 0.45;
        bits.push({ x: e.x + Math.cos(a) * r, y: e.y + 0.2, z: e.z + Math.sin(a) * r, c: C["c0cbdc"], s: 0.7 - age * 0.06 });
        continue;
      }
      const sp = (big ? 1.0 : 0.65) * (0.6 + hash(e.frame * 3 + i) * 0.8);
      const up = (hash(e.frame * 7 + i) - 0.2) * 1.1;
      const col = e.kind === "blocked" && e.side === "B" ? (i % 2 ? C["2ce8f5"] : C["ffffff"]) : i % 3 === 0 ? C["ffffff"] : C["fee761"];
      bits.push({ x: e.x + Math.cos(a) * sp * age, y: e.y + up * age - 0.05 * age * age, z: e.z + Math.sin(a) * sp * age, c: col, s: (big ? 1.3 : 0.9) * (1 - age / 11) });
    }
  }
  // the KO DASH shatters the shield: steel shards fly out from Blue
  { const a = f - SK.ko * FPB; if (a >= 0 && a < 20) { const p = SK.state[SK.ko * FPB].B; for (let i = 0; i < 14; i++) { const t = (i / 14) * Math.PI * 2; const r = 4.7 + a * 0.55;
    bits.push({ x: p[0] + Math.cos(t) * r, y: Math.max(0.3, p[1] + 4.4 + a * 0.3 - 0.03 * a * a), z: p[2] + Math.sin(t) * r, c: i % 2 ? C["c0cbdc"] : C["2ce8f5"], s: 1.0 }); } } }
  // hook notes: a small ring of sparks at the spike of the top that plays
  for (const side of ["R", "B"] as const) {
    const a = age(NOTES[side], f), p = st[side];
    if (a < 5) for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2 + f * 0.7; const r = 1.2 + a * 0.6;
      bits.push({ x: p[0] + Math.cos(t) * r, y: p[1] + 0.4 + a * 0.15, z: p[2] + Math.sin(t) * r, c: side === "R" ? (i % 2 ? C["fee761"] : C["e43b44"]) : (i % 2 ? C["2ce8f5"] : C["0099db"]), s: 0.8 - a * 0.12 }); }
  }
  if (st.R[6] > 0) for (let k = 1; k <= 9; k++) {
    const q = SK.state[(f - k + DURATION) % DURATION].R;
    bits.push({ x: q[0], y: q[1] + 3.2 + Math.sin(k + f) * 0.4, z: q[2], c: k < 3 ? C["feae34"] : k < 6 ? C["f77622"] : C["e43b44"], s: 2.0 - k * 0.15 });
  }
  S.sparks.forEach((m, i) => {
    const b = bits[i];
    m.visible = !!b && b.s > 0.05;
    if (!b) return;
    m.position.set(b.x, b.y, b.z);
    m.scale.setScalar(Math.max(0.05, b.s));
    S!.sparkMats[i].color.set(b.c);
  });
  S.hitLight.intensity = 35 * light;
  const near = SK.hits.filter((e) => e.frame <= f).pop();
  if (near) S.hitLight.position.set(near.x, near.y + 2, near.z + 2);
  const [dist, tilt, tx, ty, yaw, tz] = st.cam;
  S.camera.position.set(tx + Math.sin(yaw) * dist * Math.cos(tilt), ty + Math.sin(tilt) * dist, tz + Math.cos(yaw) * dist * Math.cos(tilt));
  S.camera.lookAt(tx, ty, tz);
  S.camera.updateMatrixWorld();
  S.renderer.render(S.scene, S.camera);
}

function drawHud(ov: CanvasRenderingContext2D, f: number) {
  const { text, panel, rect } = pixelKit(ov);
  const b = f / FPB, st = SK.state[f];
  const won = b >= SK.stop && b < SK.lift + 3;
  panel(M, 30, W - 2 * M, 56, won ? C["e43b44"] : C["c0cbdc"]);
  text("RED", W / 2 - 22, 38, "p16", C["e43b44"], "r", C["181425"]);
  text("vs", W / 2, 40, "s16", C["ead4aa"], "c");
  text("BLUE", W / 2 + 22, 38, "p16", C["2ce8f5"], "l", C["181425"]);
  if (won) text("RED WINS!", W / 2, 60, "p16", C["fee761"], "c", C["181425"]);
  else text("LAST ONE SPINNING WINS", W / 2, 62, "s16", C["fee761"], "c");
  if (b < 8 || b >= 46) {
    // the intro cards: who each side is (Red's card comes back in the last bar, for the next round)
    const red = b < 4 || b >= 46;
    const col = red ? C["e43b44"] : C["2ce8f5"];
    panel(M, 96, W - 2 * M, 66, col);
    text(red ? "RED = ATTACK" : "BLUE = DEFENSE", W / 2, 106, "p16", col, "c", C["181425"]);
    text(red ? "DASH: HITS HARD" : "SHIELD: BLOCKS HITS", W / 2, 132, "s16", C["ead4aa"], "c");
    return;
  }
  const bar = (y: number, label: string, col: string, v: number) => {
    panel(M, y, W - 2 * M, 26, col);
    text(label, M + 8, y + 5, "s16", col);
    const x0 = M + 64, w = W - 2 * M - 72;
    rect(x0, y + 8, w, 10, C["262b44"]);
    rect(x0, y + 8, Math.round(w * v), 10, col);
    if (v <= 0.001) text("OUT", x0 + w / 2, y + 5, "s16", C["e43b44"], "c");
  };
  bar(92, "RED", C["e43b44"], st.m[0]);
  bar(122, "BLUE", C["2ce8f5"], st.m[1]);
  const call = b >= 15.5 && b < 17.5 ? ["SHIELD BLOCKS!", C["2ce8f5"]] : b >= 23.3 && b < 24 ? ["RED: DASH!", C["e43b44"]]
    : b >= 24 && b < 26 ? ["SHIELD BROKEN!", C["e43b44"]] : null;
  if (call) { panel(W / 2 - 95, 160, 190, 28, call[1]); text(call[0], W / 2, 166, "s16", call[1], "c"); }
}

export const TopBattleVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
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
      k.panel(M, 470, W - 2 * M, 72, C["c0cbdc"]);
      k.text("RED", W / 2 - 20, 482, "p32", C["e43b44"], "r", C["181425"]);
      k.text("vs", W / 2, 490, "s16", C["ead4aa"], "c");
      k.text("BLUE", W / 2 + 20, 482, "p32", C["2ce8f5"], "l", C["181425"]);
      k.text("WHO SPINS LONGER?", W / 2, 520, "s16", C["fee761"], "c");
    }
    pixelKit(ov).text("@squarewavelab", W / 2, 606, "s16", C["ead4aa"], "c", C["3e2731"]);
    ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
    ctx.drawImage(ov.canvas, 0, 0);
  }, [f, ready, coverFrame]);
  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas ref={canvasRef} width={W} height={H} style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }} />
      {coverFrame === undefined ? <Audio src={staticFile("top-battle/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const TopBattle = () => (
  <Composition id="TopBattle" component={TopBattleVideo} durationInFrames={DURATION} fps={30} width={W * SCALE} height={H * SCALE} />
);

/** Reel cover (9:16): Red's DASH bouncing off Blue's shield, no result shown. */
export const TopBattleCover = () => (
  <Still id="TopBattleCover" component={TopBattleVideo} width={W * SCALE} height={H * SCALE} defaultProps={{ coverFrame: 16 * FPB + 2 }} />
);
void LAMPS;
