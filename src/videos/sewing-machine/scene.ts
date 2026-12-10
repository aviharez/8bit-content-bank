import * as THREE from "three";
import { C } from "../../lib/palette";

function tex(size: number, paint: (g: CanvasRenderingContext2D) => void, rx = 1, ry = rx) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// World coordinates (3D cutaway of a rotary-hook lockstitch sewing machine):
// - x: cloth travels right -> left (-x); needle sits at x = 0
// - y: bobbin chamber centered at (0, BOBBIN_Y, 0); needle plate at PLATE_Y; cloth at CLOTH_Y
// - z: front cutaway faces +z (toward camera)
export const BOBBIN_Y = -4.6;
export const BOBBIN_R = 3.1;
export const HOOK_IN_R = 4.5;
export const HOOK_OUT_R = 5.6;
export const LOOP_R = 4.05; // sits visibly in the empty dark air gap between bobbin (3.1) and hook (4.5)!
export const PLATE_Y = 2.8;
export const CLOTH_Y = 4.1;
export const STITCH_PITCH = 2.5;
export const N_CYAN_SEGS = 34;
export const N_ORANGE_SEGS = 12;
export const N_STITCHES_VIS = 28;
export const N_SPARKS = 8;
export const N_WEAVE = 26;

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.25, flatShading: true, ...extra });

export function setSegment(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, radius = 0.24) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) {
    m.visible = false;
    return;
  }
  m.visible = true;
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(radius, len, radius);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

export type StitchVisual = {
  group: THREE.Group;
  topBar: THREE.Mesh;
  topMat: THREE.MeshStandardMaterial;
  botBar: THREE.Mesh;
  botMat: THREE.MeshStandardMaterial;
  knot: THREE.Mesh;
  knotMat: THREE.MeshStandardMaterial;
};

export type SewingScene = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  // Mechanical assemblies
  needleGroup: THREE.Group;
  needleMat: THREE.MeshStandardMaterial;
  presserFoot: THREE.Group;
  takeUpArm: THREE.Group;
  takeUpEyePos: (angle: number) => THREE.Vector3;
  tensionDisc: THREE.Group;
  tensionMat: THREE.MeshStandardMaterial;
  spool: THREE.Group;
  hookGroup: THREE.Group;
  hookMat: THREE.MeshStandardMaterial;
  hookTipMat: THREE.MeshStandardMaterial;
  hookHalo: THREE.Mesh;
  hookHaloMat: THREE.MeshBasicMaterial;
  bobbinGroup: THREE.Group;
  bobbinCoreMat: THREE.MeshStandardMaterial;
  gearGroup: THREE.Group;
  gearToothMats: THREE.MeshStandardMaterial[];
  feedDogs: THREE.Group;
  feedDogMat: THREE.MeshStandardMaterial;
  motorMat: THREE.MeshStandardMaterial;
  casingMat: THREE.MeshStandardMaterial;
  cutEdgeMat: THREE.MeshStandardMaterial;
  // Fabric & stitches
  weaveBars: THREE.Mesh[];
  stitches: StitchVisual[];
  // Dynamic 3D threads
  cyanSegs: THREE.Mesh[];
  cyanMat: THREE.MeshStandardMaterial;
  orangeSegs: THREE.Mesh[];
  orangeMat: THREE.MeshStandardMaterial;
  // Energy pulses & sparks
  leadBead: THREE.Mesh;
  leadBeadMat: THREE.MeshBasicMaterial;
  knotSpark: THREE.Mesh;
  knotSparkMat: THREE.MeshBasicMaterial;
  tensionSparks: THREE.Mesh[];
  tensionSparkMats: THREE.MeshBasicMaterial[];
  // Dynamic lights
  chamberLight: THREE.PointLight;
  knotLight: THREE.PointLight;
};

export function buildScene(width: number, height: number): SewingScene {
  const renderer = new THREE.WebGLRenderer({
    canvas: document.createElement("canvas"),
    antialias: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["3e2731"]);
  const camera = new THREE.PerspectiveCamera(32, width / height, 1, 400);

  // Crisp 3-point lighting tuned for Endesga 32 dithering
  scene.add(new THREE.HemisphereLight(C["c0cbdc"], C["262b44"], 1.35));
  const key = new THREE.DirectionalLight(C["ead4aa"], 1.45);
  key.position.set(25, 45, 55);
  scene.add(key);
  const rim = new THREE.DirectionalLight(C["0099db"], 0.65);
  rim.position.set(-35, 10, -20);
  scene.add(rim);

  const chamberLight = new THREE.PointLight(C["ead4aa"], 16, 36, 1.3);
  chamberLight.position.set(0, BOBBIN_Y, 6);
  scene.add(chamberLight);

  // Warm work lamp above and in front, like the lamp over a sewing table
  const lamp = new THREE.PointLight(C["ead4aa"], 40, 110, 1.4);
  lamp.position.set(10, 30, 30);
  scene.add(lamp);

  // ---------------------------------------------------------------- 0. THE ROOM: wooden sewing table and plank wall behind
  const woodTable = tex(32, (g) => {
    g.fillStyle = C["b86f50"]; g.fillRect(0, 0, 32, 32);
    g.fillStyle = C["733e39"]; for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 1);
    g.fillStyle = C["e4a672"]; for (let x = 3; x < 32; x += 7) g.fillRect(x, (x * 5) % 8 + 2, 5, 1);
  }, 8, 5);
  const table = new THREE.Mesh(new THREE.BoxGeometry(150, 3, 70), new THREE.MeshStandardMaterial({ map: woodTable, roughness: 0.85 }));
  table.position.set(-4, -15.8, 8);
  scene.add(table);
  const woodWall = tex(32, (g) => {
    g.fillStyle = C["733e39"]; g.fillRect(0, 0, 32, 32);
    g.fillStyle = C["3e2731"]; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 1, 32);
    g.fillStyle = C["b86f50"]; for (let y = 3; y < 32; y += 7) g.fillRect((y * 5) % 8, y, 4, 1);
  }, 10, 6);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(220, 120), new THREE.MeshStandardMaterial({ map: woodWall, roughness: 0.9 }));
  wall.position.set(-10, 20, -26);
  scene.add(wall);

  const knotLight = new THREE.PointLight(C["fee761"], 0, 28, 1.4);
  knotLight.position.set(0, CLOTH_Y + 0.5, 4);
  scene.add(knotLight);

  // Shared materials
  const casingMat = std(C["ead4aa"], { roughness: 0.6, metalness: 0.15, emissive: new THREE.Color(C["68386c"]), emissiveIntensity: 0 });
  const darkMetal = std(C["3a4466"], { roughness: 0.6, metalness: 0.35 });
  const steelMat = std(C["c0cbdc"], { roughness: 0.45, metalness: 0.5 });
  const midSteel = std(C["8b9bb4"], { roughness: 0.5, metalness: 0.45 });
  const cutEdgeMat = std(C["be4a2f"], { roughness: 0.5, metalness: 0.2, emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0 });
  const motorMat = std(C["3a4466"], { emissive: new THREE.Color(C["5a6988"]), emissiveIntensity: 0.2 });
  const brassMat = std(C["e4a672"], { roughness: 0.45, metalness: 0.5 });
  const deepCavity = std(C["181425"], { roughness: 0.95, metalness: 0.0 });

  // ---------------------------------------------------------------- 1. LOWER MACHINE BED & CUTAWAY CASING
  const bedGroup = new THREE.Group();
  scene.add(bedGroup);

  // Back wall behind bobbin chamber (deep midnight so floating bobbin + cyan thread pop!)
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(58, 16.5, 2.0), casingMat);
  backPlate.position.set(-4, -5.2, -5.6);
  bedGroup.add(backPlate);

  // Dark circular recess behind the bobbin/hook
  const cavityDisc = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 1.2, 28), deepCavity);
  cavityDisc.rotation.x = Math.PI / 2;
  cavityDisc.position.set(0, BOBBIN_Y, -4.4);
  bedGroup.add(cavityDisc);

  // Left and right cutaway walls framing the circular chamber
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(24, 15.2, 6.8), casingMat);
  leftWall.position.set(-19.2, -5.0, -1.2);
  bedGroup.add(leftWall);
  const leftCut = new THREE.Mesh(new THREE.BoxGeometry(0.45, 15.2, 7.0), cutEdgeMat);
  leftCut.position.set(-7.1, -5.0, -1.1);
  bedGroup.add(leftCut);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(16, 15.2, 6.8), casingMat);
  rightWall.position.set(15.2, -5.0, -1.2);
  bedGroup.add(rightWall);
  const rightCut = new THREE.Mesh(new THREE.BoxGeometry(0.45, 15.2, 7.0), cutEdgeMat);
  rightCut.position.set(7.1, -5.0, -1.1);
  bedGroup.add(rightCut);

  // Bottom machine base
  const bottomBase = new THREE.Mesh(new THREE.BoxGeometry(58, 2.2, 9.0), darkMetal);
  bottomBase.position.set(-4, -13.2, -0.5);
  bedGroup.add(bottomBase);
  const bottomCut = new THREE.Mesh(new THREE.BoxGeometry(58, 0.35, 0.5), cutEdgeMat);
  bottomCut.position.set(-4, -12.1, 3.8);
  bedGroup.add(bottomCut);

  // Upper sewing machine pillar (right side) & head arm reaching over the needle
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(8.0, 22, 6.5), casingMat);
  pillar.position.set(16.5, 11.5, -2.2);
  bedGroup.add(pillar);
  const headArm = new THREE.Mesh(new THREE.BoxGeometry(22, 5.2, 6.2), casingMat);
  headArm.position.set(7.5, 18.0, -2.2);
  bedGroup.add(headArm);
  const headNose = new THREE.Mesh(new THREE.BoxGeometry(4.8, 8.8, 5.4), darkMetal);
  headNose.position.set(0, 15.2, -1.8);
  bedGroup.add(headNose);

  // Motor thermal glow bars inside the right pillar (PAD visual!)
  for (let k = 0; k < 4; k++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 0.8), motorMat);
    vent.position.set(16.5, 6.2 + k * 2.1, 1.15);
    bedGroup.add(vent);
  }
  // Ambient motor core ring around rear cavity rim (subtle dark steel until heat rises, so cyan thread owns cyan!)
  const motorRing = new THREE.Mesh(new THREE.TorusGeometry(6.85, 0.28, 8, 28), motorMat);
  motorRing.position.set(0, BOBBIN_Y, -3.7);
  bedGroup.add(motorRing);

  // ---------------------------------------------------------------- 2. NEEDLE PLATE & FEED DOGS (HATS)
  // Left & right halves of needle plate leaving a clean central slot for needle + thread!
  const plateL = new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 8.2), steelMat);
  plateL.position.set(-14.6, PLATE_Y, -0.4);
  scene.add(plateL);
  const plateR = new THREE.Mesh(new THREE.BoxGeometry(19, 0.9, 8.2), steelMat);
  plateR.position.set(11.1, PLATE_Y, -0.4);
  scene.add(plateR);
  // Thin front/back throat rails framing the needle slot
  const plateBack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 3.0), midSteel);
  plateBack.position.set(0, PLATE_Y, -3.0);
  scene.add(plateBack);

  const feedDogMat = std(C["c0cbdc"], { emissive: new THREE.Color(C["2ce8f5"]), emissiveIntensity: 0 });
  const feedDogs = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 4), feedDogMat);
    tooth.position.set(-3.2 + i * 1.15, 0.45, -1.2);
    tooth.rotation.y = Math.PI / 4;
    feedDogs.add(tooth);
  }
  const feedBar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 1.0), midSteel);
  feedBar.position.set(-1.5, 0.0, -1.2);
  feedDogs.add(feedBar);
  feedDogs.position.set(0, PLATE_Y - 0.1, 0);
  scene.add(feedDogs);

  // ---------------------------------------------------------------- 3. 8-TOOTH ROTARY DRIVE GEAR (ACID BASS!)
  const gearGroup = new THREE.Group();
  gearGroup.position.set(0, BOBBIN_Y, -3.2);
  const gearDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.55, 24), darkMetal);
  gearDisc.rotation.x = Math.PI / 2;
  gearGroup.add(gearDisc);
  const gearToothMats: THREE.MeshStandardMaterial[] = [];
  for (let t = 0; t < 8; t++) {
    const ang = (t * Math.PI) / 4;
    const tm = std(C["feae34"], { emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0.15 });
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.8), tm);
    tooth.position.set(Math.cos(ang) * 5.9, Math.sin(ang) * 5.9, 0.15);
    tooth.rotation.z = ang;
    gearGroup.add(tooth);
    gearToothMats.push(tm);
  }
  scene.add(gearGroup);

  // Fixed brass pinion marker on the left edge of the cavity pointing at active bass tooth
  const pinion = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 0.9), brassMat);
  pinion.position.set(-6.9, BOBBIN_Y, -2.8);
  scene.add(pinion);

  // ---------------------------------------------------------------- 4. FLOATING ORANGE BOBBIN (HERO!)
  const bobbinGroup = new THREE.Group();
  bobbinGroup.position.set(0, BOBBIN_Y, 0.15);

  // Bright wound orange lower thread core (high contrast against dark cavity!)
  const bobbinCoreMat = std(C["f77622"], {
    roughness: 0.55,
    metalness: 0.1,
    emissive: new THREE.Color(C["feae34"]),
    emissiveIntensity: 0.12,
  });
  const threadCore = new THREE.Mesh(new THREE.CylinderGeometry(BOBBIN_R - 0.12, BOBBIN_R - 0.12, 1.85, 20), bobbinCoreMat);
  threadCore.rotation.x = Math.PI / 2;
  bobbinGroup.add(threadCore);

  // Ridged bright gold bands on the wound bobbin thread
  const threadBandMat = std(C["d77643"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0.1 });
  for (const dz of [-0.55, 0.0, 0.55]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(BOBBIN_R - 0.1, 0.16, 6, 20), threadBandMat);
    ring.position.z = dz;
    bobbinGroup.add(ring);
  }

  // Front & back metallic flanges with spokes (warm copper/steel so orange bobbin never tints green!)
  const flangeMat = std(C["d77643"], { roughness: 0.45, metalness: 0.45 });
  for (const dz of [-1.05, 1.05]) {
    const flange = new THREE.Mesh(new THREE.TorusGeometry(BOBBIN_R - 0.2, 0.32, 6, 20), flangeMat);
    flange.position.z = dz;
    bobbinGroup.add(flange);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.32, 12), flangeMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = dz;
    bobbinGroup.add(hub);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, BOBBIN_R * 1.7, 0.24), flangeMat);
      spoke.rotation.z = (s * Math.PI) / 4;
      spoke.position.z = dz;
      bobbinGroup.add(spoke);
    }
  }
  // Center hollow hole (dark dot in middle so it looks like a real bobbin!)
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.35, 12), deepCavity);
  hole.rotation.x = Math.PI / 2;
  bobbinGroup.add(hole);
  scene.add(bobbinGroup);

  // ---------------------------------------------------------------- 5. ROTARY HOOK RING (2:1 SPEED!)
  const hookGroup = new THREE.Group();
  hookGroup.position.set(0, BOBBIN_Y, 0.35);

  const hookMat = std(C["c0cbdc"], { roughness: 0.35, metalness: 0.6, emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.05 });
  // C-shaped rotary hook arc (255 deg, leaving an open throat gap where the hook tip catches the loop!)
  const hookArc = Math.PI * 1.42;
  const hookSegs = 22;
  for (let i = 0; i < hookSegs; i++) {
    const a = (i / hookSegs) * hookArc;
    const r = (HOOK_IN_R + HOOK_OUT_R) * 0.5;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(HOOK_OUT_R - HOOK_IN_R, 1.25, 1.4), hookMat);
    seg.position.set(Math.sin(a) * r, Math.cos(a) * r, 0);
    seg.rotation.z = -a;
    hookGroup.add(seg);
  }
  // Sharp pointed HIGH-CONTRAST RED-WHITE HOOK TIP at a = 0 (12 o'clock when angle = 0!)
  const hookTipMat = std(C["e43b44"], { emissive: new THREE.Color(C["ff0044"]), emissiveIntensity: 0.45 });
  const tipBase = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.0, 4), hookTipMat);
  tipBase.position.set(-0.7, HOOK_IN_R + 0.45, 0.15);
  tipBase.rotation.z = Math.PI * 0.56;
  hookGroup.add(tipBase);
  const tipPoint = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: C["ffffff"] }));
  tipPoint.position.set(-1.55, HOOK_IN_R + 0.35, 0.2);
  hookGroup.add(tipPoint);

  // Neon overdrive halo (lights up on DROP!)
  const hookHaloMat = new THREE.MeshBasicMaterial({ color: C["2ce8f5"], transparent: true, opacity: 0.0 });
  const hookHalo = new THREE.Mesh(new THREE.TorusGeometry(HOOK_IN_R - 0.15, 0.28, 8, 32), hookHaloMat);
  hookHalo.position.z = 0.65;
  hookGroup.add(hookHalo);
  scene.add(hookGroup);

  // ---------------------------------------------------------------- 6. TWO-LAYER FABRIC & STITCHES
  const clothBot = new THREE.Mesh(new THREE.BoxGeometry(58, 0.65, 7.2), std(C["733e39"], { roughness: 0.9, metalness: 0.0 }));
  clothBot.position.set(-6, CLOTH_Y - 0.35, -0.3);
  scene.add(clothBot);
  const clothTop = new THREE.Mesh(new THREE.BoxGeometry(58, 0.65, 7.2), std(C["a22633"], { roughness: 0.85, metalness: 0.0 }));
  clothTop.position.set(-6, CLOTH_Y + 0.32, -0.3);
  scene.add(clothTop);

  // Subtle woven stripes that scroll smoothly left with the fabric so motion reads unmistakably!
  const weaveMat = std(C["be4a2f"], { roughness: 0.9, metalness: 0.0 });
  const weaveBars: THREE.Mesh[] = [];
  for (let i = 0; i < N_WEAVE; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.36, 7.28), weaveMat);
    bar.position.set(0, CLOTH_Y, -0.3);
    scene.add(bar);
    weaveBars.push(bar);
  }

  // Completed stitches marching left along the seam
  const stitches: StitchVisual[] = [];
  for (let i = 0; i < N_STITCHES_VIS; i++) {
    const group = new THREE.Group();
    const topMat = std(C["2ce8f5"], { emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.45 });
    const botMat = std(C["f77622"], { emissive: new THREE.Color(C["feae34"]), emissiveIntensity: 0.4 });
    const knotMat = std(C["fee761"], { emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0.55 });
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(STITCH_PITCH * 0.84, 0.34, 0.45), topMat);
    topBar.position.set(0, CLOTH_Y + 0.72, 0.0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(STITCH_PITCH * 0.84, 0.34, 0.45), botMat);
    botBar.position.set(0, CLOTH_Y - 0.72, 0.0);
    const knot = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), knotMat);
    knot.position.set(STITCH_PITCH * 0.42, CLOTH_Y, 0.0);
    group.add(topBar, botBar, knot);
    scene.add(group);
    stitches.push({ group, topBar, topMat, botBar, botMat, knot, knotMat });
  }

  // ---------------------------------------------------------------- 7. NEEDLE, PRESSER FOOT, TAKE-UP LEVER, TENSION DISC, SPOOL
  // Presser foot holding cloth down just behind/left of needle
  const presserFoot = new THREE.Group();
  const footShoe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 2.2), midSteel);
  footShoe.position.set(-2.2, CLOTH_Y + 0.95, -0.8);
  const footShaft = new THREE.Mesh(new THREE.BoxGeometry(0.75, 8.0, 0.75), midSteel);
  footShaft.position.set(-2.4, CLOTH_Y + 5.2, -0.8);
  presserFoot.add(footShoe, footShaft);
  scene.add(presserFoot);

  // Tapered gleaming steel needle + clamp bar
  const needleGroup = new THREE.Group();
  const needleMat = std(C["ffffff"], { roughness: 0.25, metalness: 0.75, emissive: new THREE.Color(C["2ce8f5"]), emissiveIntensity: 0.1 });
  const needleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 9.5, 8), needleMat);
  needleShaft.position.set(0, 4.9, 0);
  const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.3, 8), needleMat);
  needleTip.rotation.x = Math.PI;
  needleTip.position.set(0, -0.45, 0);
  const needleClamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.4), steelMat);
  needleClamp.position.set(0, 10.6, 0);
  // Bright eye ring near the tip so viewer sees where the cyan thread passes!
  const needleEye = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 6, 10), new THREE.MeshBasicMaterial({ color: C["2ce8f5"] }));
  needleEye.position.set(0, 0.55, 0.1);
  needleGroup.add(needleShaft, needleTip, needleClamp, needleEye);
  scene.add(needleGroup);

  // Take-up lever (pivoting crimson/silver arm at top-right: CLAP!)
  const TAKEUP_PIVOT = new THREE.Vector3(7.6, 13.8, 0.3);
  const TAKEUP_LEN = 4.6;
  const takeUpArm = new THREE.Group();
  takeUpArm.position.copy(TAKEUP_PIVOT);
  const armBar = new THREE.Mesh(new THREE.BoxGeometry(TAKEUP_LEN, 0.9, 0.7), std(C["e43b44"], { roughness: 0.45, metalness: 0.35 }));
  armBar.position.set(-TAKEUP_LEN / 2, 0, 0);
  const armTip = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.16, 6, 12), steelMat);
  armTip.position.set(-TAKEUP_LEN, 0, 0);
  takeUpArm.add(armBar, armTip);
  scene.add(takeUpArm);
  const takeUpEyePos = (angle: number) =>
    new THREE.Vector3(TAKEUP_PIVOT.x - Math.cos(angle) * TAKEUP_LEN, TAKEUP_PIVOT.y - Math.sin(angle) * TAKEUP_LEN, TAKEUP_PIVOT.z);

  // Tension disc (SNARE ROLL in climb!)
  const tensionDisc = new THREE.Group();
  tensionDisc.position.set(9.2, 9.6, 0.4);
  const tensionMat = std(C["feae34"], { roughness: 0.4, metalness: 0.55, emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0.1 });
  const tWheel = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.9, 14), tensionMat);
  tWheel.rotation.x = Math.PI / 2;
  const tCap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 10), steelMat);
  tCap.rotation.x = Math.PI / 2;
  tensionDisc.add(tWheel, tCap);
  scene.add(tensionDisc);

  // Upper cyan thread spool
  const spool = new THREE.Group();
  spool.position.set(13.2, 14.5, 0.0);
  const spoolThread = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, 3.8, 16),
    std(C["0099db"], { emissive: new THREE.Color(C["2ce8f5"]), emissiveIntensity: 0.3 }),
  );
  const spoolTop = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.4, 16), brassMat);
  spoolTop.position.y = 2.0;
  const spoolBot = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.4, 16), brassMat);
  spoolBot.position.y = -2.0;
  spool.add(spoolThread, spoolTop, spoolBot);
  scene.add(spool);

  // ---------------------------------------------------------------- 8. DYNAMIC 3D THREAD SEGMENTS + SPARKS
  const segGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  // Vivid electric cyan upper thread (MeshStandard with high cyan emissive so it NEVER washes out to grey/white!)
  const cyanMat = std(C["0099db"], { emissive: new THREE.Color(C["2ce8f5"]), emissiveIntensity: 0.95, roughness: 0.3, metalness: 0.0 });
  const cyanSegs = Array.from({ length: N_CYAN_SEGS }, () => {
    const m = new THREE.Mesh(segGeo, cyanMat);
    scene.add(m);
    return m;
  });

  const orangeMat = std(C["feae34"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0.65, roughness: 0.4 });
  const orangeSegs = Array.from({ length: N_ORANGE_SEGS }, () => {
    const m = new THREE.Mesh(segGeo, orangeMat);
    scene.add(m);
    return m;
  });

  // Glowing melody pulse bead racing along the cyan thread loop!
  const leadBeadMat = new THREE.MeshBasicMaterial({ color: C["ffffff"] });
  const leadBead = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), leadBeadMat);
  scene.add(leadBead);

  // Knot-lock flash spark right inside the fabric!
  const knotSparkMat = new THREE.MeshBasicMaterial({ color: C["fee761"] });
  const knotSpark = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), knotSparkMat);
  knotSpark.position.set(0, CLOTH_Y, 0.8);
  knotSpark.visible = false;
  scene.add(knotSpark);

  // Tension disc sparks for snare roll in climb (bars 13-14)
  const tensionSparkMats = Array.from({ length: N_SPARKS }, () => new THREE.MeshBasicMaterial({ color: C["fee761"] }));
  const tensionSparks = tensionSparkMats.map((m) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), m);
    s.visible = false;
    scene.add(s);
    return s;
  });

  return {
    renderer, scene, camera,
    needleGroup, needleMat, presserFoot, takeUpArm, takeUpEyePos,
    tensionDisc, tensionMat, spool,
    hookGroup, hookMat, hookTipMat, hookHalo, hookHaloMat,
    bobbinGroup, bobbinCoreMat,
    gearGroup, gearToothMats,
    feedDogs, feedDogMat,
    motorMat, casingMat, cutEdgeMat,
    weaveBars, stitches,
    cyanSegs, cyanMat, orangeSegs, orangeMat,
    leadBead, leadBeadMat,
    knotSpark, knotSparkMat,
    tensionSparks, tensionSparkMats,
    chamberLight, knotLight,
  };
}
