import React, { useLayoutEffect, useRef, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Composition, staticFile, Still, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";
import { C, quantize } from "../../lib/palette";
import { fontsReady } from "../../lib/fonts";
import { pixelKit } from "../../lib/pixel2d";
import {
  BOBBIN_R,
  BOBBIN_Y,
  buildScene,
  CLOTH_Y,
  LOOP_R,
  N_CYAN_SEGS,
  N_ORANGE_SEGS,
  N_SPARKS,
  N_STITCHES_VIS,
  N_WEAVE,
  PLATE_Y,
  setSegment,
  SewingScene,
  STITCH_PITCH,
} from "./scene";
import timeline from "../../../public/sewing-machine/timeline.json";

// Low-res base frame 360x640, quantized to Endesga 32 + Bayer dither, scaled 3x -> 1080x1920.
// Strictly frame-pure: every visual property is computed solely from frame f and timeline.json.
const W = 360;
const H = 640;
const SCALE = 3;
const M = 28;

type Frame = {
  b: number;
  sec: string;
  spm: number;
  s: number;
  phase: number;
  hold: boolean;
  heat: number;
  neon: number;
  gearAngle: number;
  cam: number[];
};
type Ev = {
  id: string;
  beat: number;
  frame: number;
  entityId: string;
  action: string;
  instrument: string;
  velocity: number;
  durationBeats: number;
  section: string;
  tone?: number;
  tooth?: number;
};
type TL = {
  fps: number;
  bpm: number;
  framesPerBeat: number;
  totalFrames: number;
  slowmo: number;
  totalStitches: number;
  frames: Frame[];
  events: Ev[];
};

const T = timeline as unknown as TL;
const FPS = T.fps;
const DURATION = T.totalFrames;

const KICKS = T.events.filter((e) => e.instrument === "kick");
const BASS = T.events.filter((e) => e.instrument === "bass");
const LEADS = T.events.filter((e) => e.instrument === "lead");
const CLAPS = T.events.filter((e) => e.instrument === "clap");
const STABS = T.events.filter((e) => e.instrument === "stab");
const HATS = T.events.filter((e) => e.instrument === "hats");
const OPENHATS = T.events.filter((e) => e.instrument === "openhat");
const SNARES = T.events.filter((e) => e.instrument === "snare");
const PADS = T.events.filter((e) => e.instrument === "pad");

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ease = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const lerpCol = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t));

/** Decaying impact envelope peaking sharply on the exact event frame. */
function bump(f: number, at: number, fall = 2.6): number {
  const k = f - at;
  if (k < -1 || k > fall * 4) return 0;
  return k <= 0 ? 1 + k : Math.exp(-k / fall);
}

function maxBump(evs: Ev[], f: number, fall = 2.6): number {
  let m = 0;
  for (const e of evs) {
    if (e.frame > f + 1) break;
    if (f - e.frame > fall * 4) continue;
    const b = bump(f, e.frame, fall);
    if (b > m) m = b;
  }
  return m;
}

let S: SewingScene | null = null;
const proj = new THREE.Vector3();

/** Needle tip Y coordinate as a smooth function of stitch phase in [0, 1). */
function needleTipY(phase: number): number {
  const TOP_Y = 7.4;
  const BOT_Y = -1.35;
  if (phase < 0.20) {
    // Crisp plunge through cloth into cutaway chamber!
    return TOP_Y + (BOT_Y - TOP_Y) * ease(phase / 0.20);
  }
  if (phase < 0.30) {
    // Slight lift opens the cyan loop right in front of the hook tip
    return BOT_Y + 1.45 * ease((phase - 0.20) / 0.10);
  }
  if (phase < 0.72) {
    // Smooth withdrawal back above the cloth while hook carries loop 360 deg around bobbin
    return BOT_Y + 1.45 + (TOP_Y - (BOT_Y + 1.45)) * ease((phase - 0.30) / 0.42);
  }
  // Clear above cloth during knot snap & fabric feed
  return TOP_Y;
}

/** Take-up lever pivot angle (positive = dipped for slack, negative = snapped UP to tighten knot!). */
function takeUpAngle(phase: number): number {
  if (phase < 0.25) return -0.35 + 0.45 * ease(phase / 0.25);
  if (phase < 0.74) return 0.10 + 0.55 * Math.sin(((phase - 0.25) / 0.49) * Math.PI);
  if (phase < 0.88) return 0.10 - 0.75 * ease((phase - 0.74) / 0.14); // SHARP UPWARD SNAP!
  return -0.65 + 0.30 * ease((phase - 0.88) / 0.12);
}

function render3D(f: number): Frame {
  S ??= buildScene(W, H);
  const fr = T.frames[f];
  const ph = fr.phase;

  // Event-driven visual envelopes (exact 1:1 sync with audio!)
  const kickFl = maxBump(KICKS, f, 3.0);
  const bassFl = maxBump(BASS, f, 2.0);
  const leadFl = maxBump(LEADS, f, 2.5);
  const clapFl = maxBump(CLAPS, f, 2.8);
  const stabFl = maxBump(STABS, f, 3.8);
  const hatFl = maxBump(HATS, f, 1.8);
  const openHatFl = maxBump(OPENHATS, f, 2.5);
  const snareFl = maxBump(SNARES, f, 2.2);

  // ---------------------------------------------------------------- 1. NEEDLE, PRESSER FOOT, TAKE-UP LEVER
  const tipY = fr.hold ? 8.1 : needleTipY(ph);
  S.needleGroup.position.set(0, tipY, 0);
  S.needleMat.emissiveIntensity = 0.1 + 1.5 * kickFl + (fr.hold ? 1.2 : 0);

  const tuAng = fr.hold ? -0.68 : takeUpAngle(ph) - 0.18 * clapFl;
  S.takeUpArm.rotation.z = tuAng;
  const tuEye = S.takeUpEyePos(tuAng);

  // Presser foot slight bounce on kick/snare
  S.presserFoot.position.y = 0.12 * kickFl + 0.15 * snareFl;

  // Tension disc rotates & sparks on snare roll (climb)
  S.tensionDisc.rotation.z = -fr.s * 1.4;
  S.tensionMat.emissiveIntensity = 0.15 + 1.8 * snareFl + 0.6 * fr.heat;
  for (let i = 0; i < N_SPARKS; i++) {
    const sp = S.tensionSparks[i];
    const on = snareFl > 0.15 || (fr.hold && i % 2 === 0);
    sp.visible = on;
    if (on) {
      const ang = (i / N_SPARKS) * Math.PI * 2 + f * 0.45;
      const dist = 1.6 + (1.0 - snareFl) * 2.4 + (i % 3) * 0.5;
      sp.position.set(9.2 + Math.cos(ang) * dist, 9.6 + Math.sin(ang) * dist, 1.1);
      const sc = Math.max(0.2, (snareFl + (fr.hold ? 0.6 : 0)) * 1.1);
      sp.scale.setScalar(sc);
      S.tensionSparkMats[i].color.set(i % 2 === 0 ? C["fee761"] : C["ffffff"]);
    }
  }

  // Spool spins smoothly with stitch count
  S.spool.rotation.y = fr.s * 2.4;

  // ---------------------------------------------------------------- 2. ROTARY HOOK (2:1 RATIO) & FLOATING BOBBIN
  // Exact 2:1 angular velocity: 4*pi per stitch; at phase = 0.26 -> theta = 0 (12 o'clock right at needle loop!)
  const hookTheta = fr.hold ? ((f * 0.55) % (Math.PI * 2)) : (ph - 0.26) * Math.PI * 4;
  S.hookGroup.rotation.z = -hookTheta;
  S.hookMat.emissive.copy(lerpCol(C["0099db"], C["2ce8f5"], fr.neon));
  S.hookMat.emissiveIntensity = 0.08 + 0.75 * openHatFl + 0.55 * fr.neon;
  S.hookTipMat.emissiveIntensity = 0.45 + 1.5 * openHatFl + 0.9 * kickFl;

  // Overdrive neon halo around rotary hook on DROP!
  S.hookHalo.visible = fr.neon > 0.02 || fr.hold;
  S.hookHaloMat.opacity = fr.hold ? 0.7 : fr.neon * (0.55 + 0.45 * kickFl);
  S.hookHaloMat.color.set(kickFl > 0.5 ? C["fee761"] : C["2ce8f5"]);

  // Floating orange bobbin: subtle gentle vibration & warm core glow on stabs/drop (NO axle — visibly floating!)
  S.bobbinGroup.rotation.z = -fr.s * 0.75;
  S.bobbinCoreMat.emissiveIntensity = 0.12 + 0.7 * stabFl + 0.45 * fr.neon + 0.35 * kickFl;

  // ---------------------------------------------------------------- 3. 8-TOOTH ROTARY DRIVE GEAR (ACID BASS!)
  S.gearGroup.rotation.z = -fr.gearAngle;
  // Find active bass event's tooth (or nearest tooth to pointer on left)
  let activeTooth = -1;
  for (let i = BASS.length - 1; i >= 0; i--) {
    if (BASS[i].frame <= f) {
      activeTooth = BASS[i].tooth ?? 0;
      break;
    }
  }
  S.gearToothMats.forEach((tm, idx) => {
    const lit = idx === activeTooth ? bassFl : 0;
    tm.emissiveIntensity = 0.12 + 1.8 * lit + 0.4 * fr.heat;
    tm.color.set(lit > 0.5 ? C["fee761"] : C["feae34"]);
  });

  // ---------------------------------------------------------------- 4. FEED DOGS (HATS) & FABRIC MOTION
  // Feed dogs rise during feed phase (0.85..1.00) or pulse briskly on metal_hat ticks!
  const feedStep = ph >= 0.85 ? Math.sin(((ph - 0.85) / 0.15) * Math.PI) : 0;
  const dogLift = Math.max(feedStep * 0.42, hatFl * 0.35);
  S.feedDogs.position.set(-feedStep * 0.8, PLATE_Y - 0.12 + dogLift, 0);
  S.feedDogMat.emissiveIntensity = 0.05 + 1.3 * hatFl;

  // Motor housing thermal glow (PAD! Stays subtle dark slate in slow-mo, glows warm amber-red as heat rises)
  const activePad = [...PADS].reverse().find((e) => e.frame <= f);
  const padLevel = activePad ? activePad.velocity : 0.55;
  const motorCol = lerpCol(C["5a6988"], C["f77622"], fr.heat);
  S.motorMat.color.copy(motorCol);
  S.motorMat.emissive.copy(motorCol);
  S.motorMat.emissiveIntensity = 0.15 + 0.35 * padLevel * fr.heat + 0.85 * fr.heat + 0.25 * kickFl * fr.heat;
  S.casingMat.emissiveIntensity = 0.22 * fr.neon;
  S.cutEdgeMat.emissiveIntensity = 0.45 * fr.heat + 0.35 * fr.neon;

  // Fabric smooth step: advances left cleanly at end of each stitch (exact periodic wrap across 76 stitches!)
  const stitchInt = Math.floor(fr.s + 1e-6);
  const feedFrac = ph >= 0.85 ? ease((ph - 0.85) / 0.15) : 0;
  const clothProgress = fr.hold ? stitchInt : stitchInt + feedFrac;

  // Woven cloth stripes scrolling left seamlessly
  const weaveSpacing = STITCH_PITCH;
  const shiftMod = ((clothProgress * STITCH_PITCH) % weaveSpacing + weaveSpacing) % weaveSpacing;
  for (let i = 0; i < N_WEAVE; i++) {
    S.weaveBars[i].position.x = 18 - i * weaveSpacing - shiftMod;
  }

  // Completed stitches marching left along the seam!
  // Drop stitches are indices 42..73; their neon zig-zag embroidery fades gracefully back to normal during `turn` via fr.neon
  for (let i = 0; i < N_STITCHES_VIS; i++) {
    const k = stitchInt - i - 1;
    const st = S.stitches[i];
    const x = -(clothProgress - (k + 0.5)) * STITCH_PITCH;
    st.group.position.set(x, 0, 0);
    st.group.visible = x > -34 && x < 2.5;

    const isDropStitch = k >= 42 && k < 74;
    const neonAmt = isDropStitch ? fr.neon : 0;
    const zigZ = neonAmt > 0.01 ? (k % 2 === 0 ? 2.0 : -2.0) * neonAmt : 0;
    const zigYaw = neonAmt > 0.01 ? (k % 2 === 0 ? 0.7 : -0.7) * neonAmt : 0;

    st.topBar.position.z = zigZ;
    st.topBar.rotation.y = zigYaw;
    st.topBar.scale.set(1 + 0.35 * neonAmt, 1 + 1.4 * neonAmt, 1 + 2.4 * neonAmt);
    st.botBar.position.z = -zigZ * 0.6;
    st.botBar.rotation.y = -zigYaw * 0.6;
    st.knot.position.z = zigZ;
    st.knot.scale.setScalar(1 + 1.4 * neonAmt + (i === 0 ? 0.5 * clapFl : 0));

    // Colour & pulse: normal = crisp cyan top + orange bottom; drop = electric neon cyan/magenta/gold!
    const pulse = (i === 0 ? Math.max(clapFl, stabFl) : stabFl * Math.exp(-i * 0.14));
    if (neonAmt > 0.05) {
      const topHex = k % 2 === 0 ? C["2ce8f5"] : C["ff0044"];
      const botHex = k % 2 === 0 ? C["fee761"] : C["f77622"];
      st.topMat.color.copy(lerpCol(C["2ce8f5"], topHex, neonAmt));
      st.topMat.emissive.copy(st.topMat.color);
      st.topMat.emissiveIntensity = 0.55 + 0.9 * neonAmt + 1.2 * pulse;
      st.botMat.color.copy(lerpCol(C["f77622"], botHex, neonAmt));
      st.botMat.emissive.copy(st.botMat.color);
      st.botMat.emissiveIntensity = 0.45 + 0.7 * neonAmt + 0.9 * pulse;
      st.knotMat.emissiveIntensity = 0.7 + 1.2 * neonAmt + 1.2 * pulse;
    } else {
      st.topMat.color.set(C["2ce8f5"]);
      st.topMat.emissive.set(C["0099db"]);
      st.topMat.emissiveIntensity = 0.45 + 1.2 * pulse;
      st.botMat.color.set(C["f77622"]);
      st.botMat.emissive.set(C["feae34"]);
      st.botMat.emissiveIntensity = 0.4 + 0.9 * pulse;
      st.knotMat.emissiveIntensity = 0.55 + 1.3 * pulse;
    }
  }

  // ---------------------------------------------------------------- 5. DYNAMIC 3D CYAN UPPER THREAD & 360° WRAP!
  const pts: THREE.Vector3[] = [];
  const spoolOut = new THREE.Vector3(12.2, 13.5, 0.9);
  const tensionPt = new THREE.Vector3(9.2, 9.6, 1.0);
  const needleTopGuide = new THREE.Vector3(0.45, 11.2, 0.35);
  const needleEye = new THREE.Vector3(0.0, tipY + 0.55, 0.25);
  const clothEntry = new THREE.Vector3(0.0, CLOTH_Y, 0.2);

  // Upper supply path (4 segments)
  pts.push(spoolOut, tensionPt, tuEye, needleTopGuide, needleEye);

  // Lower dynamic loop path below cloth: builds exact 3D wrap around the floating orange bobbin!
  const loopPts: THREE.Vector3[] = [];
  if (fr.hold) {
    // Needle poised high right before drop: taut gleaming thread ready to plunge
    loopPts.push(needleEye, clothEntry);
  } else if (ph < 0.26) {
    // Phase 1: Needle plunges down & rises slightly to bulge a crisp cyan loop to the right (+x)
    const bulge = ph > 0.18 ? ease((ph - 0.18) / 0.08) * 1.85 : 0;
    const midY = (clothEntry.y + needleEye.y) * 0.5;
    loopPts.push(
      needleEye,
      new THREE.Vector3(bulge, needleEye.y + 0.35, 0.55),
      new THREE.Vector3(bulge * 0.85, midY, 0.45),
      clothEntry,
    );
  } else if (ph < 0.76) {
    // Phase 2: 360-DEGREE WRAP AROUND THE FLOATING ORANGE BOBBIN!
    // u in [0, 1] -> alpha sweeps 0 -> 2*pi right on the red-white rotary hook tip!
    const u = (ph - 0.26) / 0.50;
    const alpha = u * Math.PI * 2;
    const N_ARC = 12;

    // Strand A (front of floating bobbin, z = +1.75): from needleEye -> clothEntry -> clockwise arc 0..alpha
    loopPts.push(needleEye, new THREE.Vector3(0.15, CLOTH_Y, 0.35), new THREE.Vector3(0.35, PLATE_Y, 0.85));
    for (let i = 0; i <= N_ARC; i++) {
      const a = (i / N_ARC) * alpha;
      const zFront = 1.65 * Math.sin(Math.min(1, (i / Math.max(1, N_ARC)) * 2.5) * (Math.PI / 2));
      loopPts.push(new THREE.Vector3(LOOP_R * Math.sin(a), BOBBIN_Y + LOOP_R * Math.cos(a), 0.25 + zFront));
    }
    // Strand B (back/opposite side of bobbin, z = -1.45): returns smoothly from hook tip back up to clothEntry!
    const N_RET = 10;
    for (let i = 1; i <= N_RET; i++) {
      const frac = i / N_RET;
      // Blend angle back smoothly behind the bobbin so the loop visibly encloses the floating bobbin!
      const a = alpha * (1 - frac);
      const r = LOOP_R * (1 - 0.12 * Math.sin(frac * Math.PI));
      const zBack = -1.55 * Math.sin(frac * Math.PI);
      loopPts.push(new THREE.Vector3(r * Math.sin(a), BOBBIN_Y + r * Math.cos(a), 0.1 + zBack));
    }
    loopPts.push(new THREE.Vector3(-0.2, PLATE_Y, -0.3), new THREE.Vector3(-0.15, CLOTH_Y, -0.1));
  } else if (ph < 0.92) {
    // Phase 3: LOOP SLIPS FREE & SNAPS TIGHT UPWARD INTO THE CLOTH!
    const w = ease((ph - 0.76) / 0.16);
    const botY = (BOBBIN_Y - LOOP_R) + (CLOTH_Y - (BOBBIN_Y - LOOP_R)) * w;
    const spread = 2.6 * (1 - w);
    loopPts.push(
      needleEye,
      clothEntry,
      new THREE.Vector3(spread, (CLOTH_Y + botY) * 0.5, 0.9 * (1 - w)),
      new THREE.Vector3(0, botY, 0.5 * (1 - w)),
      new THREE.Vector3(-spread, (CLOTH_Y + botY) * 0.5, -0.7 * (1 - w)),
      clothEntry,
    );
  } else {
    // Phase 4: Locked taut while cloth feeds left
    loopPts.push(needleEye, clothEntry);
  }

  // Combine upper path + loop path into segments (keep vivid electric cyan at all times!)
  const allCyan: THREE.Vector3[] = [...pts, ...loopPts.slice(1)];
  const cyanRadius = 0.42 + 0.08 * leadFl + 0.05 * fr.neon;
  S.cyanMat.emissiveIntensity = 0.85 + 0.55 * leadFl + 0.45 * fr.neon;
  S.cyanMat.color.set(C["0099db"]);
  S.cyanMat.emissive.set(C["2ce8f5"]);

  for (let i = 0; i < N_CYAN_SEGS; i++) {
    if (i + 1 < allCyan.length) {
      setSegment(S.cyanSegs[i], allCyan[i], allCyan[i + 1], cyanRadius);
    } else {
      S.cyanSegs[i].visible = false;
    }
  }

  // ---------------------------------------------------------------- 6. DYNAMIC 3D ORANGE LOWER THREAD (FROM FLOATING BOBBIN!)
  const bobbinExit = new THREE.Vector3(0.4, BOBBIN_Y + BOBBIN_R - 0.1, 0.35);
  // As the cyan loop wraps underneath (ph 0.48..0.88), the orange thread gets visibly hooked & yanked taut!
  const pullBias = ph >= 0.48 && ph < 0.90 ? Math.sin(((ph - 0.48) / 0.42) * Math.PI) : 0;
  const oPts: THREE.Vector3[] = [
    bobbinExit,
    new THREE.Vector3(0.55 + 0.85 * pullBias, BOBBIN_Y + BOBBIN_R + 1.35, 0.65),
    new THREE.Vector3(0.25 + 0.4 * pullBias, PLATE_Y - 0.4, 0.35),
    new THREE.Vector3(0.0, CLOTH_Y - 0.1, 0.15),
  ];
  S.orangeMat.emissiveIntensity = 0.6 + 0.9 * stabFl + 0.4 * fr.neon;
  for (let i = 0; i < N_ORANGE_SEGS; i++) {
    if (i + 1 < oPts.length) {
      setSegment(S.orangeSegs[i], oPts[i], oPts[i + 1], 0.36 + 0.05 * stabFl);
    } else {
      S.orangeSegs[i].visible = false;
    }
  }

  // ---------------------------------------------------------------- 7. LEAD MELODY ENERGY BEAD + KNOT SPARK
  // Place the glowing melody bead right along the active cyan loop (follows lead notes!)
  const activeLeadIdx = LEADS.reduce((acc, e, idx) => (e.frame <= f ? idx : acc), 0);
  const loopLen = Math.max(2, loopPts.length);
  const beadT = ((activeLeadIdx % 7) / 6) * 0.85 + 0.08;
  const bi = Math.min(loopLen - 2, Math.floor(beadT * (loopLen - 1)));
  const bf = beadT * (loopLen - 1) - bi;
  S.leadBead.position.lerpVectors(loopPts[bi], loopPts[bi + 1], bf);
  S.leadBead.scale.setScalar(0.55 + 1.05 * leadFl + 0.25 * fr.neon);
  S.leadBead.rotation.set(f * 0.15, f * 0.22, 0);
  S.leadBeadMat.color.set(leadFl > 0.5 ? C["ffffff"] : C["fee761"]);

  // Knot lock spark inside the cloth on CLAP / STAB / knot snap!
  const snapFlash = Math.max(clapFl, stabFl * 0.85, ph >= 0.86 && ph <= 0.95 ? 0.8 : 0);
  S.knotSpark.visible = snapFlash > 0.12;
  S.knotSpark.scale.setScalar(0.4 + 1.35 * snapFlash);
  S.knotSpark.rotation.z = f * 0.35;
  S.knotSparkMat.color.set(snapFlash > 0.65 ? C["ffffff"] : C["fee761"]);

  // Dynamic lights (warm cream -> gold so orange bobbin stays rich orange and never tints green!)
  S.chamberLight.color.copy(lerpCol(C["ead4aa"], C["feae34"], fr.neon * 0.7 + stabFl * 0.3));
  S.chamberLight.intensity = 15 + 18 * kickFl + 22 * fr.neon;
  S.knotLight.intensity = 42 * snapFlash + 18 * fr.neon;

  // ---------------------------------------------------------------- 8. CAMERA
  const [dist, tilt, tx, ty, yaw] = fr.cam;
  S.camera.position.set(
    tx + Math.sin(yaw) * dist * Math.cos(tilt),
    ty + Math.sin(tilt) * dist,
    Math.cos(yaw) * dist * Math.cos(tilt),
  );
  S.camera.lookAt(tx, ty, 0);
  S.camera.updateMatrixWorld();
  S.renderer.render(S.scene, S.camera);
  return fr;
}

function toScreen(x: number, y: number, z: number) {
  proj.set(x, y, z).project(S!.camera);
  return { x: ((proj.x + 1) / 2) * W, y: ((1 - proj.y) / 2) * H };
}

/** Crisp pixel arrow on the 2D HUD overlay (bars 1-2 wordless visual cue). */
function pixelArrow(ov: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, col: string) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const ux = dx / len;
  const uy = dy / len;
  ov.fillStyle = C["181425"];
  for (let t = 0; t <= len - 7; t += 1) ov.fillRect(Math.round(a.x + ux * t) - 3, Math.round(a.y + uy * t) - 3, 7, 7);
  ov.fillStyle = col;
  for (let t = 0; t <= len - 7; t += 1) ov.fillRect(Math.round(a.x + ux * t) - 2, Math.round(a.y + uy * t) - 2, 5, 5);
  const hx = b.x;
  const hy = b.y;
  const bx = b.x - ux * 11;
  const by = b.y - uy * 11;
  for (const [w, c] of [
    [10, C["181425"]],
    [7, col],
  ] as [number, string][]) {
    ov.fillStyle = c;
    ov.beginPath();
    ov.moveTo(hx + ux * (w - 5), hy + uy * (w - 5));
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

  // Top HUD: Title + 2 clean readouts (cover shifts down inside 3:4 center crop y=80..560!)
  const top = cover ? 86 : 30;
  const isDrop = fr.sec === "drop";
  panel(M, top, W - 2 * M, 34, isDrop ? C["2ce8f5"] : C["c0cbdc"]);
  text("HOW IT TIES A KNOT", W / 2, top + 10, "p16", C["fee761"], "c", C["be4a2f"]);

  panel(M, top + 40, W - 2 * M, 50, isDrop ? C["f77622"] : C["8b9bb4"]);
  text(isDrop ? "MAX SPEED" : "SPEED", M + 10, top + 46, "s16", isDrop ? C["ff0044"] : C["8b9bb4"]);
  text(
    `${fr.spm.toLocaleString("en-US")} SPM`,
    M + 10,
    top + 64,
    "p16",
    isDrop ? C["2ce8f5"] : C["ffffff"],
    "l",
    C["181425"],
  );
  text("SLOW-MO", W - M - 10, top + 46, "s16", C["8b9bb4"], "r");
  text(`${T.slowmo}x`, W - M - 10, top + 64, "p16", C["fee761"], "r");

  // Bars 1-2: crisp wordless pixel arrows showing plunge -> 360° wrap -> snap lock! (clamped below HUD y=132)
  if (!cover && fr.b < 8) {
    const ph = fr.phase;
    const clampHud = (p: { x: number; y: number }) => ({ x: p.x, y: Math.max(134, Math.min(540, p.y)) });
    if (ph < 0.25) {
      const grow = ease(ph / 0.16);
      const a = clampHud(toScreen(-3.2, 8.2, 1.0));
      const b0 = clampHud(toScreen(-3.2, 2.2, 1.0));
      pixelArrow(ov, a, { x: a.x + (b0.x - a.x) * grow, y: a.y + (b0.y - a.y) * grow }, C["2ce8f5"]);
    } else if (ph < 0.76) {
      // Tangential arrow following the cyan loop around the floating orange bobbin!
      const u = (ph - 0.26) / 0.50;
      const ang = u * Math.PI * 2;
      const rArr = 6.3;
      const a0 = ang - 0.35;
      const a1 = ang + 0.28;
      const p0 = clampHud(toScreen(rArr * Math.sin(a0), BOBBIN_Y + rArr * Math.cos(a0), 1.5));
      const p1 = clampHud(toScreen(rArr * Math.sin(a1), BOBBIN_Y + rArr * Math.cos(a1), 1.5));
      pixelArrow(ov, p0, p1, C["2ce8f5"]);
    } else if (ph < 0.96) {
      const grow = ease((ph - 0.76) / 0.12);
      const a = clampHud(toScreen(3.8, 2.6, 1.0));
      const b0 = clampHud(toScreen(3.8, 7.6, 1.0));
      pixelArrow(ov, a, { x: a.x + (b0.x - a.x) * grow, y: a.y + (b0.y - a.y) * grow }, C["fee761"]);
    }
  }

  // Bars 3-4: highlight the floating bobbin mystery (cleanly in the dark gap below HUD, zero obstruction of the bobbin!)
  if (!cover && fr.b >= 8 && fr.b < 16) {
    const y = 132;
    panel(M, y, W - 2 * M, 28, C["feae34"]);
    text("THE BOBBIN FLOATS", W / 2, y + 7, "s16", C["fee761"], "c");
  }

  // Watermark, cream with a dark shadow so it reads on the wooden table
  text("@squarewavelab", W / 2, 606, "s16", C["ead4aa"], "c", C["3e2731"]);

  ov.putImageData(quantize(ov.getImageData(0, 0, W, H), 0, true), 0, 0);
  ctx.drawImage(ov.canvas, 0, 0);
}

export const SewingMachineVideo: React.FC<{ coverFrame?: number }> = ({ coverFrame }) => {
  const current = useCurrentFrame();
  const f = coverFrame ?? current;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Loading pixel fonts"));
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    fontsReady
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle, continueRender, cancelRender]);

  useLayoutEffect(() => {
    if (!ready || !canvasRef.current) return;
    if (!overlayRef.current) {
      overlayRef.current = document.createElement("canvas");
      overlayRef.current.width = W;
      overlayRef.current.height = H;
    }
    drawFrame(
      canvasRef.current.getContext("2d", { willReadFrequently: true })!,
      overlayRef.current.getContext("2d", { willReadFrequently: true })!,
      f,
      coverFrame !== undefined,
    );
  }, [f, ready, coverFrame]);

  return (
    <AbsoluteFill style={{ backgroundColor: C["181425"] }}>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: W * SCALE, height: H * SCALE, imageRendering: "pixelated" }}
      />
      {coverFrame === undefined ? <Audio src={staticFile("sewing-machine/track.wav")} /> : null}
    </AbsoluteFill>
  );
};

export const SewingMachine = () => (
  <Composition
    id="SewingMachine"
    component={SewingMachineVideo}
    durationInFrames={DURATION}
    fps={FPS}
    width={W * SCALE}
    height={H * SCALE}
  />
);

/** Reel cover (9:16): dramatic drop frame with glowing neon embroidery + cyan loop wrapping around floating orange bobbin! */
export const SewingMachineCover = () => (
  <Still
    id="SewingMachineCover"
    component={SewingMachineVideo}
    width={W * SCALE}
    height={H * SCALE}
    defaultProps={{ coverFrame: 723 }}
  />
);
