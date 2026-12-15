import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";

// A concrete dam at night across a valley, the reservoir behind it, a small town downstream.
// World units: the dam is 30 wide (x -15..15), 14 high (y 0..14), 4 deep (z -2..2); downstream is +z.
export const DAM = { w: 30, h: 14, d: 4, blocks: 6 };
export const GAP = { x0: -5, x1: 5 }; // the two middle blocks burst out
export const GAUGE_X = 10.5;

const hex = (i: number) => `#${PALETTE[i]}`;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  paint(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const glow = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

export type Cam = { pos: [number, number, number]; target: [number, number, number]; fov?: number };
export type Pose = {
  cam: { from: Cam; to: Cam; t: number };
  level: number; // reservoir surface, 0..1 of the dam's height
  surge: number; // 0..1 the gauge's lit steps
  throb: number; // 0..1 the face's red strain glow (the pressure voice's 8th pulses)
  heat: number; // 0..1 escalation
  kick: number; // 0..1 the crest lamps
  hat: number; // 0..1 the tower strobe
  spurts: number[][]; // [x, y, age 0..1, big 0|1|2]
  splash: number[][]; // [x, z, age]
  crack: number; // 0..1 the main crack's length / width
  burst: number; // 0..1 the middle blocks flying out
  flood: number; // 0..1 the flood front running to the town
  townDark: number; // 1 once the flood reaches the town
  siren: number; // 0..1 the siren lamps' brightness (follows the siren's pitch)
  dark: number; // 0..1 the silence dims every light
  frame: number; // for the foam's scroll
};

export type DamScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  faceMat: THREE.MeshStandardMaterial; middle: THREE.Mesh[]; chunks: { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3; r: THREE.Vector3 }[];
  crackCanvas: HTMLCanvasElement; crackTex: THREE.CanvasTexture; water: THREE.Mesh; fall: THREE.Mesh; flood: THREE.Mesh;
  foamTex: THREE.CanvasTexture; drops: THREE.Mesh[]; splashes: THREE.Mesh[]; gauge: THREE.MeshStandardMaterial[];
  crestLamps: THREE.MeshStandardMaterial[]; crestLight: THREE.PointLight; strobe: THREE.MeshStandardMaterial;
  windows: THREE.MeshStandardMaterial; townLight: THREE.PointLight; sirenMats: THREE.MeshStandardMaterial[]; sirenLight: THREE.PointLight;
  hemi: THREE.HemisphereLight; moon: THREE.DirectionalLight; lastCrack: number;
};

function house(w: number, h: number, d: number, wall: string, roof: string, windows: THREE.Material) {
  const g = new THREE.Group();
  g.add(box(w, h, d, mat(wall), 0, h / 2, 0));
  const r = box(w + 0.6, 0.8, d + 0.6, mat(roof), 0, h + 0.4, 0);
  g.add(r);
  g.add(box(w * 0.6, h * 0.35, 0.1, windows, 0, h * 0.55, d / 2 + 0.06));
  return g;
}

export function buildScene(width: number, height: number): DamScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(40, width / height, 1, 900);
  camera.setViewOffset(width, height, 0, 84, width, height); // the dam sits between the HUD panels

  const hemi = new THREE.HemisphereLight(C["8b9bb4"], C["262b44"], 0.9);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(C["c0cbdc"], 1.1);
  moon.position.set(60, 70, 50);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 });
  scene.add(moon);

  // ---------------------------------------------------------------- sky: stars, a moon, far ridges
  const sky = canvasTex(256, 128, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 256, 128);
    g.fillStyle = hex(24); g.fillRect(0, 70, 256, 58);
    for (let k = 0; k < 90; k++) { g.fillStyle = hex(hash(k) > 0.8 ? 19 : 21); g.fillRect(Math.floor(hash(k + 7) * 256), Math.floor(hash(k + 31) * 80), 1, 1); }
    g.fillStyle = hex(2); g.beginPath(); g.arc(200, 26, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = hex(23);
    for (let x = 0; x < 256; x++) { const h = 22 + 14 * Math.sin(x * 0.05) + 8 * Math.sin(x * 0.13 + 1); g.fillRect(x, 128 - h, 1, h); }
  });
  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshBasicMaterial({ map: sky }));
  skyMesh.position.set(-40, 70, -230);
  skyMesh.lookAt(0, 70, 0);
  scene.add(skyMesh);

  // ---------------------------------------------------------------- the valley: floor, two hillsides, a river
  const grass = canvasTex(64, 64, (g) => {
    g.fillStyle = hex(14); g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 160; k++) { g.fillStyle = hex(hash(k) > 0.5 ? 15 : 13); g.fillRect(Math.floor(hash(k + 3) * 64), Math.floor(hash(k + 9) * 64), 2, 2); }
  }, 30, 30);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 100);
  floor.receiveShadow = true;
  scene.add(floor);
  const rock = canvasTex(64, 64, (g) => {
    g.fillStyle = hex(14); g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 120; k++) { g.fillStyle = hex([15, 22, 23, 13][k % 4]); g.fillRect(Math.floor(hash(k + 5) * 64), Math.floor(hash(k + 15) * 64), 3, 2); }
  }, 8, 8);
  // terraced valley sides: low enough that the reservoir behind the dam and the town in front stay in view
  const rockMat = new THREE.MeshStandardMaterial({ map: rock, roughness: 1 });
  for (const s of [-1, 1]) {
    scene.add(box(14, 17, 240, rockMat, s * 22, 8.5, -60));
    scene.add(box(20, 24, 240, rockMat, s * 39, 12, -60));
    scene.add(box(14, 6, 140, rockMat, s * 24, 3, 75));
  }
  const river = box(6, 0.2, 200, mat(C["124e89"], { roughness: 0.3 }), 0, 0.1, 102);
  scene.add(river);

  // ---------------------------------------------------------------- the reservoir behind the dam
  const water = new THREE.Mesh(new THREE.PlaneGeometry(140, 220), mat(C["124e89"], { roughness: 0.2, metalness: 0.2, emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.55 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, DAM.h * 0.8, -DAM.d / 2 - 110);
  scene.add(water);

  // ---------------------------------------------------------------- the dam: 6 concrete blocks, a crest road, a tower
  const concrete = canvasTex(32, 64, (g) => {
    g.fillStyle = hex(20); g.fillRect(0, 0, 32, 64);
    for (let k = 0; k < 60; k++) { g.fillStyle = hex(21); g.fillRect(Math.floor(hash(k + 2) * 32), Math.floor(hash(k + 4) * 64), 1, 1); }
    g.fillStyle = hex(21); g.fillRect(0, 0, 1, 64); g.fillRect(0, 31, 32, 1);
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.9, emissive: new THREE.Color(C["a22633"]), emissiveIntensity: 0 });
  const bw = DAM.w / DAM.blocks;
  const middle: THREE.Mesh[] = [];
  for (let k = 0; k < DAM.blocks; k++) {
    const x = -DAM.w / 2 + bw * (k + 0.5);
    const b = box(bw - 0.1, DAM.h, DAM.d, faceMat, x, DAM.h / 2, 0);
    scene.add(b);
    if (x > GAP.x0 && x < GAP.x1) middle.push(b);
  }
  scene.add(box(DAM.w + 2, 0.6, DAM.d + 1, mat(C["8b9bb4"]), 0, DAM.h + 0.3, 0)); // crest road
  for (let k = 0; k < 16; k++) scene.add(box(0.2, 0.8, 0.2, mat(C["5a6988"]), -DAM.w / 2 + 1 + k * 1.86, DAM.h + 1, DAM.d / 2)); // railing
  scene.add(box(DAM.w + 2, 0.15, 0.15, mat(C["5a6988"]), 0, DAM.h + 1.35, DAM.d / 2));
  // control tower on the crest (its roof strobe blinks on the off-beats)
  scene.add(box(3.2, 4.5, 3.2, mat(C["5a6988"]), -11, DAM.h + 2.85, -0.2));
  scene.add(box(2.4, 1.0, 0.1, glow(C["feae34"], 0.7), -11, DAM.h + 3.6, 1.45));
  const strobe = glow(C["ffffff"], 0);
  scene.add(box(0.8, 0.6, 0.8, strobe, -11, DAM.h + 5.4, -0.2));
  // crest lamps (the kick)
  const crestLamps = [glow(C["f77622"], 0.3), glow(C["f77622"], 0.3)];
  [-6, 6].forEach((x, i) => {
    scene.add(box(0.25, 2.4, 0.25, mat(C["3a4466"]), x, DAM.h + 1.8, DAM.d / 2 - 0.3));
    scene.add(box(0.9, 0.6, 0.9, crestLamps[i], x, DAM.h + 3.2, DAM.d / 2 - 0.3));
  });
  const crestLight = new THREE.PointLight(C["f77622"], 0, 40, 1.5);
  crestLight.position.set(0, DAM.h + 4, 4);
  scene.add(crestLight);
  // the staff gauge on the face: 8 marks, one per scale step
  scene.add(box(1.4, 9.4, 0.2, mat(C["262b44"]), GAUGE_X, 7.5, DAM.d / 2 + 0.1));
  const gauge: THREE.MeshStandardMaterial[] = [];
  for (let k = 0; k < 8; k++) {
    const m = glow(C["3a4466"], 0.2);
    gauge.push(m);
    scene.add(box(1.0, 0.8, 0.15, m, GAUGE_X, 3.4 + k * 1.15, DAM.d / 2 + 0.22));
  }
  // the crack overlay on the face (redrawn when the crack grows)
  const crackCanvas = document.createElement("canvas");
  crackCanvas.width = 96; crackCanvas.height = 48;
  const crackTex = new THREE.CanvasTexture(crackCanvas);
  crackTex.magFilter = crackTex.minFilter = THREE.NearestFilter;
  crackTex.generateMipmaps = false;
  crackTex.colorSpace = THREE.SRGBColorSpace;
  const crackPlane = new THREE.Mesh(new THREE.PlaneGeometry(DAM.w, DAM.h), new THREE.MeshBasicMaterial({ map: crackTex, transparent: true }));
  crackPlane.position.set(0, DAM.h / 2, DAM.d / 2 + 0.05);
  scene.add(crackPlane);

  // the burst: the two middle blocks as 3 x 6 chunks that fly downstream
  const chunks: DamScene["chunks"] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) {
    const m = box(3.2, 2.3, DAM.d * 0.9, faceMat);
    const p = new THREE.Vector3(GAP.x0 + 1.67 + i * 3.33, 1.17 + j * 2.33, 0);
    const r = (n: number) => hash(i * 17 + j * 5 + n);
    chunks.push({ m, p, v: new THREE.Vector3((i - 1) * 4 + (r(1) - 0.5) * 6, 4 + r(2) * 8, 14 + r(3) * 14), r: new THREE.Vector3(r(4) * 6, r(5) * 6, r(6) * 6) });
    m.visible = false;
    scene.add(m);
  }
  // the torrent through the gap, and the flood running down the valley (scrolling foam)
  const foamTex = canvasTex(32, 32, (g) => {
    g.fillStyle = hex(17); g.fillRect(0, 0, 32, 32);
    for (let k = 0; k < 40; k++) { g.fillStyle = hex(hash(k) > 0.6 ? 19 : 18); g.fillRect(Math.floor(hash(k + 1) * 32), Math.floor(hash(k + 2) * 32), 3, 1); }
  }, 3, 8);
  const floodMat = new THREE.MeshStandardMaterial({ map: foamTex, roughness: 0.3, emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.35 });
  const fall = box(1, 1, 1, floodMat);
  fall.visible = false;
  scene.add(fall);
  const flood = box(1, 1, 1, floodMat);
  flood.visible = false;
  scene.add(flood);

  // spurts: 16 jets x 5 drops; splashes: 10 x 4 drops
  const dropMat = glow(C["2ce8f5"], 0.8);
  const drops: THREE.Mesh[] = [];
  for (let k = 0; k < 80; k++) { const m = box(0.8, 0.8, 0.8, dropMat); m.castShadow = false; m.visible = false; drops.push(m); scene.add(m); }
  const splashMat = glow(C["ffffff"], 0.8);
  const splashes: THREE.Mesh[] = [];
  for (let k = 0; k < 40; k++) { const m = box(0.6, 0.6, 0.6, splashMat); m.castShadow = false; m.visible = false; splashes.push(m); scene.add(m); }

  // ---------------------------------------------------------------- the town downstream, its siren
  const windows = glow(C["feae34"], 1.0);
  const spots: [number, number, number][] = [[-9, 13, 0.2], [-13, 18, -0.3], [-8, 22, 0.1], [-12, 27, 0.4], [-8, 31, -0.2], [9, 12, 0.3], [13, 17, 0], [8, 22, -0.4], [12, 27, 0.2], [9, 31, -0.1]];
  spots.forEach(([x, z, ry], k) => {
    const h = house(3 + (k % 3), 2.6 + (k % 2), 3, hex([2, 3, 20, 29][k % 4]), hex([0, 5, 7, 22][k % 4]), windows);
    h.position.set(x, 0, z);
    h.rotation.y = ry;
    scene.add(h);
  });
  const townLight = new THREE.PointLight(C["feae34"], 300, 60, 1.6);
  townLight.position.set(0, 8, 24);
  scene.add(townLight);
  const sirenMats = [glow(C["ff0044"], 0), glow(C["ff0044"], 0)];
  [[-6, 16], [6, 26]].forEach(([x, z], i) => {
    scene.add(box(0.4, 7, 0.4, mat(C["3a4466"]), x, 3.5, z));
    scene.add(box(1.4, 1.2, 1.4, sirenMats[i], x, 7.4, z));
  });
  const sirenLight = new THREE.PointLight(C["ff0044"], 0, 70, 1.4);
  sirenLight.position.set(1, 10, 20);
  scene.add(sirenLight);

  return {
    renderer, scene, camera, faceMat, middle, chunks, crackCanvas, crackTex, water, fall, flood, foamTex, drops, splashes,
    gauge, crestLamps, crestLight, strobe, windows, townLight, sirenMats, sirenLight, hemi, moon, lastCrack: -1,
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function drawCrack(S: DamScene, c: number) {
  const g = S.crackCanvas.getContext("2d")!;
  g.clearRect(0, 0, 96, 48);
  if (c <= 0) return;
  // a jagged crack from the middle of the face, growing out to both sides and up; it widens past 0.7
  const pts: [number, number][] = [];
  const n = 24;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    pts.push([48 + (t - 0.5) * 70 + Math.round((hash(k) - 0.5) * 4), 30 - Math.round(Math.sin(t * 9) * 3 + (hash(k + 50) - 0.5) * 4) - Math.round(t * 6)]);
  }
  const half = Math.ceil((n / 2) * Math.min(1, c / 0.7));
  const w = c > 0.7 ? 1 + Math.round((c - 0.7) * 8) : 1;
  g.fillStyle = hex(25);
  for (let k = n / 2 - half; k < n / 2 + half; k++) {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= steps; s++) g.fillRect(Math.round(x0 + ((x1 - x0) * s) / steps), Math.round(y0 + ((y1 - y0) * s) / steps), 1, w);
  }
  if (c > 0.7) { g.fillStyle = hex(17); g.fillRect(47, 30, 3, w); }
}

export function applyPose(S: DamScene, p: Pose) {
  const { from, to, t } = p.cam;
  S.camera.fov = mix(from.fov ?? 40, to.fov ?? 40, t);
  S.camera.position.set(mix(from.pos[0], to.pos[0], t), mix(from.pos[1], to.pos[1], t), mix(from.pos[2], to.pos[2], t));
  S.camera.lookAt(mix(from.target[0], to.target[0], t), mix(from.target[1], to.target[1], t), mix(from.target[2], to.target[2], t));
  S.camera.updateProjectionMatrix();

  const lit = 1 - 0.75 * p.dark;
  S.hemi.intensity = 0.9 * lit;
  S.moon.intensity = 1.1 * lit;
  S.water.position.y = DAM.h * p.level;
  S.faceMat.emissiveIntensity = p.throb * (0.15 + 0.45 * p.heat);
  S.crestLamps.forEach((m) => (m.emissiveIntensity = (0.3 + 1.6 * p.kick) * lit));
  S.crestLight.intensity = 120 * p.kick * lit;
  S.strobe.emissiveIntensity = 2 * p.hat * lit;
  const step = Math.round(p.surge * 7);
  S.gauge.forEach((m, k) => {
    const on = p.surge > 0 && k <= step;
    m.color.set(on ? (k >= 6 ? C["e43b44"] : k >= 4 ? C["feae34"] : C["63c74d"]) : C["3a4466"]);
    m.emissive.set(m.color);
    m.emissiveIntensity = on ? 1.2 : 0.2;
  });
  const cq = Math.round(p.crack * 40) / 40;
  if (cq !== S.lastCrack) { drawCrack(S, cq); S.crackTex.needsUpdate = true; S.lastCrack = cq; }

  // the burst: the middle blocks go, the chunks fly (t in beats-ish units), the torrent and the flood run
  const bt = p.burst * 2.5 * 0.4;
  S.middle.forEach((m) => (m.visible = p.burst <= 0));
  S.chunks.forEach((c) => {
    c.m.visible = p.burst > 0;
    if (!c.m.visible) return;
    const y = Math.max(0.6, c.p.y + c.v.y * bt - 22 * bt * bt);
    c.m.position.set(c.p.x + c.v.x * bt, y, c.p.z + c.v.z * bt);
    c.m.rotation.set(c.r.x * bt, c.r.y * bt, c.r.z * bt);
  });
  const on = p.flood > 0;
  S.fall.visible = S.flood.visible = on;
  if (on) {
    const top = DAM.h * p.level;
    S.fall.scale.set(GAP.x1 - GAP.x0 - 0.4, top, DAM.d + 2);
    S.fall.position.set(0, top / 2, 0.5);
    const len = 4 + 80 * p.flood, wid = 10 + 22 * p.flood, hgt = 2.5 + 1.2 * p.throb;
    S.flood.scale.set(wid, hgt, len);
    S.flood.position.set(0, hgt / 2, 2 + len / 2);
    S.foamTex.offset.y = -p.frame * 0.09;
  }

  // spurts and splashes
  S.drops.forEach((m) => (m.visible = false));
  p.spurts.slice(0, 16).forEach(([x, y, a, big], i) => {
    for (let k = 0; k < 5; k++) {
      const ak = a - k * 0.07;
      const m = S.drops[i * 5 + k];
      if (ak < 0) continue;
      const reach = big === 1 ? 6 : big === 2 ? 2 : 4;
      m.visible = true;
      m.position.set(x, Math.max(0.3, y - 10 * ak * ak), DAM.d / 2 + 0.4 + reach * ak);
      const s = big === 1 ? 1.5 : 1;
      m.scale.set(s, s, s);
    }
  });
  S.splashes.forEach((m) => (m.visible = false));
  p.splash.slice(0, 10).forEach(([x, z, a], i) => {
    for (let k = 0; k < 4; k++) {
      const m = S.splashes[i * 4 + k];
      const ang = (k / 4) * Math.PI * 2;
      m.visible = true;
      m.position.set(x + Math.cos(ang) * 1.5 * a, 3 + 4 * a - 8 * a * a, z + Math.sin(ang) * 1.5 * a);
    }
  });

  // the town: lit, then dark once the flood reaches it; the siren lamps follow the siren's pitch
  S.windows.emissiveIntensity = p.townDark ? 0 : 1.0 * lit;
  S.townLight.intensity = p.townDark ? 0 : 300 * lit;
  S.sirenMats.forEach((m) => (m.emissiveIntensity = 0.2 + 2.2 * p.siren));
  S.sirenLight.intensity = 500 * p.siren;
}

export function project(S: DamScene, v: readonly [number, number, number], w: number, h: number): [number, number] {
  const q = new THREE.Vector3(...v).project(S.camera);
  return [Math.round(((q.x + 1) / 2) * w), Math.round(((1 - q.y) / 2) * h)];
}
