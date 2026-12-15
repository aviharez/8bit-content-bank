import * as THREE from "three";
import { C } from "../../lib/palette";

// A yellow research sub sinking down the side of a deep-sea canyon, from just under the bright surface to past its
// crush depth. The sub stays at the origin (length along x, nose at +x); the world slides up with the depth
// (1 m = 0.05 units). The water's pressure is drawn as arrows pushing on the hull: they grow and redden with depth and
// shove in on every kick. Each dent pushes the hull's own vertices in where it lands, so the damage adds up.
export const M_TO_U = 0.05;
const R = 2.2;
export const SEAM_X = [-3.5, 1.5, -0.5, 3.5];

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...o });
const glow = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
}

// where each of the 15 dents lands: along the hull, and round it (0 = the side facing the camera, pi/2 = the top)
export const DENTS = Array.from({ length: 15 }, (_, i) => ({
  x: -5.2 + 10.4 * hash(i * 3 + 200),
  a: -0.5 + 2.2 * hash(i * 3 + 201),
}));

export type Cam = { pos: [number, number, number]; target: [number, number, number]; fov?: number };
export type Pose = {
  cam: { from: Cam; to: Cam; t: number };
  depth: number; // metres
  heat: number; // 0..1 escalation
  kick: number; // 0..1 the nose lamps, the pressure shove
  hat: number; // 0..1 the red alarm lamp
  ping: number; // 0..1 the sonar ring's age (1 = gone)
  creak: number; // 0..1 the hull squeeze
  dentHit: number; // 0..1 a dent landing
  crush: number; // 0..1 dents done
  implode: number; // 0..1
  bolts: number[][]; // [x, side, age]
  leakOpen: number; // seams open (0..4)
  leakHit: number[][]; // [seam, age]
  bubbles: number[][]; // [i, age]
  b: number; // beat
};

type Arrow = { g: THREE.Group; base: THREE.Vector3; dir: THREE.Vector3 };
export type SubScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; fog: THREE.Fog;
  sub: THREE.Group; hull: THREE.Mesh; rest: Float32Array; prop: THREE.Group; noseLamps: THREE.MeshStandardMaterial; noseLight: THREE.PointLight;
  alarm: THREE.MeshStandardMaterial; alarmLight: THREE.PointLight; ports: THREE.MeshStandardMaterial; fittings: THREE.Group;
  seams: THREE.Mesh[]; sprays: THREE.Mesh[]; boltBits: THREE.Mesh[]; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial;
  arrows: Arrow[]; arrowMat: THREE.MeshStandardMaterial;
  world: THREE.Group; surface: THREE.Mesh; surfTex: THREE.CanvasTexture; snow: THREE.Mesh[];
  debris: { m: THREE.Mesh; v: THREE.Vector3; r: THREE.Vector3 }[]; bubbles: THREE.Mesh[];
  hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight;
};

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

export function buildScene(width: number, height: number): SubScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(C["124e89"], 40, 130);
  scene.fog = fog;
  scene.background = new THREE.Color(C["124e89"]);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 400);
  camera.setViewOffset(width, height, 0, 70, width, height); // the sub sits between the HUD and the monitor

  const hemi = new THREE.HemisphereLight(C["8b9bb4"], C["181425"], 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(C["c0cbdc"], 1.4); // light from the surface, fading with depth
  sun.position.set(10, 60, 20);
  scene.add(sun);
  const key = new THREE.DirectionalLight(C["ead4aa"], 1.2); // the sub's own work light, from the camera side
  key.position.set(20, 8, 40);
  scene.add(key);

  // ---------------------------------------------------------------- the sub: one lathed hull, nose at +x
  const sub = new THREE.Group();
  scene.add(sub);
  const prof: THREE.Vector2[] = [];
  prof.push(new THREE.Vector2(0.01, -9.6), new THREE.Vector2(0.7, -9.4), new THREE.Vector2(1.3, -8.6), new THREE.Vector2(1.8, -7.6), new THREE.Vector2(2.1, -6.6));
  for (let y = -6; y <= 6.01; y += 0.5) prof.push(new THREE.Vector2(R, y));
  for (let k = 1; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); prof.push(new THREE.Vector2(Math.max(0.01, R * Math.cos(a)), 6 + 2.4 * Math.sin(a))); }
  const geo = new THREE.LatheGeometry(prof, 28);
  geo.rotateZ(-Math.PI / 2); // the lathe's y axis becomes the sub's x axis
  const hull = new THREE.Mesh(geo, mat(C["feae34"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0.22 }));
  sub.add(hull);
  const rest = Float32Array.from(geo.attributes.position.array as Float32Array);
  // fittings ride on the hull (they shrink with it in the implosion)
  const fittings = new THREE.Group();
  sub.add(fittings);
  const red = mat(C["e43b44"]);
  fittings.add(new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 8), mat(C["2ce8f5"], { emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.7 })).translateX(8.3));
  const noseLamps = glow(C["fee761"], 0.6);
  fittings.add(box(0.5, 0.6, 0.6, noseLamps, 7.6, -1.4, 1.0), box(0.5, 0.6, 0.6, noseLamps, 7.6, -1.4, -1.0));
  const noseLight = new THREE.PointLight(C["fee761"], 0, 40, 1.4);
  noseLight.position.set(11, -1, 2);
  sub.add(noseLight);
  fittings.add(box(1.6, 3.8, 0.2, red, -8.4, 0, 0), box(1.6, 0.2, 3.8, red, -8.4, 0, 0));
  const prop = new THREE.Group();
  prop.position.x = -10;
  prop.add(box(0.3, 2.6, 0.5, mat(C["5a6988"])), box(0.3, 0.5, 2.6, mat(C["5a6988"])));
  fittings.add(prop);
  // the sail with the red alarm lamp (the off-beat hats) and a mast
  fittings.add(box(3.4, 1.8, 1.6, mat(C["feae34"]), 1.0, R + 0.6, 0), box(3.6, 0.3, 1.8, red, 1.0, R + 1.5, 0));
  fittings.add(box(0.2, 1.6, 0.2, mat(C["3a4466"]), 0.0, R + 2.3, 0));
  const alarm = glow(C["ff0044"], 0.2);
  fittings.add(box(0.8, 0.6, 0.8, alarm, 2.0, R + 1.95, 0));
  const alarmLight = new THREE.PointLight(C["ff0044"], 0, 30, 1.4);
  alarmLight.position.set(2, R + 4, 3);
  sub.add(alarmLight);
  const ports = glow(C["fee761"], 1.0);
  for (const x of [-4.4, -1.6, 1.2, 4.0]) fittings.add(box(0.9, 0.9, 0.3, ports, x, 0.3, R - 0.02));
  fittings.add(box(12.8, 0.25, 0.25, red, 0, -0.9, R - 0.02)); // the stripe
  // seam lines with rivets, the side facing the camera
  const seamLine = mat(C["be4a2f"]);
  const rivetMat = mat(C["733e39"]);
  for (const x of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.12, 28, 1, true), seamLine);
    s.rotation.z = Math.PI / 2;
    s.position.x = x;
    fittings.add(s);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) fittings.add(box(0.22, 0.22, 0.22, rivetMat, x, Math.sin(a) * R, Math.cos(a) * R));
  }
  // the leak seams: a cyan crack ring at each seam, and 4 seams x 6 spray cubes
  const seams: THREE.Mesh[] = SEAM_X.map((x) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.22, 28, 1, true), glow(C["2ce8f5"], 1.2));
    m.rotation.z = Math.PI / 2;
    m.position.x = x;
    m.visible = false;
    fittings.add(m);
    return m;
  });
  const sprayMat = glow(C["ffffff"], 0.9);
  const sprays: THREE.Mesh[] = [];
  for (let k = 0; k < 24; k++) { const m = box(0.45, 0.45, 0.45, sprayMat); m.visible = false; sprays.push(m); scene.add(m); }
  const boltMat = mat(C["c0cbdc"], { emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 0.4 });
  const boltBits: THREE.Mesh[] = [];
  for (let k = 0; k < 12; k++) { const m = box(0.35, 0.35, 0.35, boltMat); m.visible = false; boltBits.push(m); scene.add(m); }

  // ---------------------------------------------------------------- the pressure: arrows pushing in on the hull
  const arrowMat = glow(C["c0cbdc"], 0.6);
  const arrows: Arrow[] = [];
  const mk = (base: THREE.Vector3, dir: THREE.Vector3) => {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.0, 4), arrowMat);
    head.position.y = -0.5; // the tip at the group's origin, pointing -y
    head.rotation.x = Math.PI;
    const shaft = box(0.32, 1, 0.32, arrowMat, 0, 0, 0);
    shaft.name = "shaft";
    g.add(head, shaft);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
    scene.add(g);
    arrows.push({ g, base, dir: dir.clone().normalize() });
  };
  for (const x of [-5.5, -2, 2, 5.5]) { mk(new THREE.Vector3(x, R, 0.6), new THREE.Vector3(0, -1, 0)); mk(new THREE.Vector3(x, -R, 0.6), new THREE.Vector3(0, 1, 0)); }
  mk(new THREE.Vector3(8.8, 0, 0), new THREE.Vector3(-1, 0, 0));
  mk(new THREE.Vector3(-10.2, 0, 0), new THREE.Vector3(1, 0, 0));

  // the sonar ring (every bar's 1): it grows from the sub, facing the camera
  const ringMat = new THREE.MeshBasicMaterial({ color: C["2ce8f5"], transparent: true, fog: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), ringMat);
  scene.add(ring);

  // ---------------------------------------------------------------- the world: surface, canyon wall, snow, floor
  const world = new THREE.Group();
  scene.add(world);
  // the surface seen from below: bright, rippling, 4 units above the sub at the start
  const surfTex = canvasTex(64, 64, (g) => {
    g.fillStyle = C["0099db"]; g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 70; k++) { g.fillStyle = hash(k) > 0.5 ? C["2ce8f5"] : C["c0cbdc"]; g.fillRect(Math.floor(hash(k + 1) * 64), Math.floor(hash(k + 2) * 64), 4 + Math.floor(hash(k + 3) * 6), 1); }
  }, 12, 12);
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshBasicMaterial({ map: surfTex, side: THREE.DoubleSide, fog: false }));
  surface.rotation.x = Math.PI / 2;
  surface.position.y = 9;
  world.add(surface);
  // the canyon wall behind: rock strata in big slabs, every 3 units, each jutting a little differently
  const rock = [mat(C["3a4466"]), mat(C["262b44"]), mat(C["5a6988"]), mat(C["193c3e"])];
  for (let k = 0; k < 32; k++) {
    const y = 4 - k * 2.6;
    world.add(box(70, 2.6, 8, rock[k % 4], -30 + 8 * hash(k + 1), y, -26 + 4 * hash(k + 2)));
  }
  // a cliff edge on the left, nearer: ledges you pass on the way down
  for (let k = 0; k < 34; k++) {
    const y = 3 - k * 2.4;
    world.add(box(9 + 5 * hash(k + 40), 2.4, 10 + 4 * hash(k + 42), rock[(k + 1) % 4], -27 + 3 * hash(k + 43), y, -8 + 3 * hash(k + 44)));
  }
  // life on the ledges: green weed near the top, cyan glow lower, pink sea whips deep down
  for (let k = 0; k < 48; k++) {
    const y = 4.4 - k * 1.6;
    const c = y > -18 ? C["63c74d"] : y > -42 ? C["2ce8f5"] : C["b55088"];
    world.add(box(0.6, 1.0 + 1.2 * hash(k + 62), 0.6, glow(c, 0.9), -22 + 4 * hash(k + 60), y, -4 + 4 * hash(k + 61)));
  }
  // the trench floor far below (seen past the crush depth)
  world.add(box(160, 2, 120, mat(C["262b44"]), 0, -76, -20));
  for (let k = 0; k < 24; k++) world.add(box(4 + 6 * hash(k + 80), 2 + 4 * hash(k + 81), 4 + 6 * hash(k + 82), rock[k % 4], -50 + 100 * hash(k + 83), -74, -60 + 70 * hash(k + 84)));
  // marine snow: specks that hang still in the water, so they slide up past the sinking sub
  const snowMat = new THREE.MeshBasicMaterial({ color: C["c0cbdc"] });
  const snow: THREE.Mesh[] = [];
  for (let k = 0; k < 90; k++) { const m = box(0.18, 0.18, 0.18, snowMat); snow.push(m); scene.add(m); }

  // ---------------------------------------------------------------- the implosion: hull pieces, then the bubbles
  const debris: SubScene["debris"] = [];
  const hullBit = mat(C["feae34"]), hullBit2 = mat(C["f77622"]);
  for (let k = 0; k < 34; k++) {
    const m = box(0.6 + 0.9 * hash(k + 100), 0.3 + 0.5 * hash(k + 101), 0.6, k % 3 ? hullBit : hullBit2);
    m.visible = false;
    scene.add(m);
    const a = hash(k + 102) * Math.PI * 2, e = (hash(k + 103) - 0.5) * 2;
    debris.push({ m, v: new THREE.Vector3(Math.cos(a) * 7, e * 4, Math.sin(a) * 5), r: new THREE.Vector3(hash(k + 104) * 8, hash(k + 105) * 8, 0) });
  }
  const bubbleMat = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], emissive: new THREE.Color(C["8b9bb4"]), emissiveIntensity: 0.5 });
  const bubbles: THREE.Mesh[] = [];
  for (let k = 0; k < 23; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + 0.45 * hash(k + 120), 1), bubbleMat); m.visible = false; bubbles.push(m); scene.add(m); }

  return {
    renderer, scene, camera, fog, sub, hull, rest, prop, noseLamps, noseLight, alarm, alarmLight, ports, fittings, seams, sprays,
    boltBits, ring, ringMat, arrows, arrowMat, world, surface, surfTex, snow, debris, bubbles, hemi, sun,
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpColor = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
const angDiff = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

function deformHull(S: SubScene, p: Pose) {
  const pos = S.hull.geometry.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const hits = Math.round(p.crush * 15);
  const squeeze = 1 - 0.05 * p.creak;
  for (let i = 0; i < arr.length; i += 3) {
    const x = S.rest[i], y = S.rest[i + 1], z = S.rest[i + 2];
    const r = Math.hypot(y, z);
    if (r < 1e-4) { arr[i] = x; arr[i + 1] = y; arr[i + 2] = z; continue; }
    const phi = Math.atan2(y, z);
    let push = 0;
    for (let k = 0; k < hits; k++) {
      const dd = DENTS[k];
      const e = ((x - dd.x) / 1.5) ** 2 + (angDiff(phi, dd.a) / 0.55) ** 2;
      if (e > 9) continue;
      const amt = 0.95 + (k === hits - 1 ? 0.45 * p.dentHit : 0);
      push += amt * Math.exp(-e);
    }
    // the implosion: the middle goes first, the whole hull folds to nothing in a quarter beat
    const fold = 1 - p.implode * (0.55 + 0.45 * Math.exp(-(x * x) / 10));
    const nr = Math.max(0.15, (r - push) * squeeze) * fold;
    arr[i] = x * (1 - 0.6 * p.implode);
    arr[i + 1] = (y / r) * nr;
    arr[i + 2] = (z / r) * nr;
  }
  pos.needsUpdate = true;
  S.hull.geometry.computeVertexNormals();
}

export function applyPose(S: SubScene, p: Pose) {
  const { from, to, t } = p.cam;
  const sh = 0.35 * p.dentHit;
  S.camera.fov = mix(from.fov ?? 40, to.fov ?? 40, t);
  S.camera.position.set(mix(from.pos[0], to.pos[0], t) + sh, mix(from.pos[1], to.pos[1], t) - sh * 0.6, mix(from.pos[2], to.pos[2], t));
  S.camera.lookAt(mix(from.target[0], to.target[0], t), mix(from.target[1], to.target[1], t), mix(from.target[2], to.target[2], t));
  S.camera.updateProjectionMatrix();

  // the water darkens with depth: blue near the surface, black past the crush depth
  const d = p.depth;
  const water = d < 500 ? lerpColor(C["0099db"], C["262b44"], Math.sqrt(d / 500)) : lerpColor(C["262b44"], C["181425"], (d - 500) / 500);
  (S.scene.background as THREE.Color).copy(water);
  S.fog.color.copy(water);
  const lit = Math.max(0.15, 1 - d / 1100);
  S.sun.intensity = 1.4 * lit;
  S.hemi.intensity = 0.35 + 0.65 * lit;

  // the world slides up as the sub sinks; the surface ripples
  const wy = (d - 40) * M_TO_U;
  S.world.position.y = wy;
  S.surface.visible = wy < 30;
  S.surfTex.offset.set(p.b * 0.05, p.b * 0.02);
  S.snow.forEach((m, k) => {
    const span = 30;
    const y = (((hash(k + 7) * span + wy) % span) + span) % span - span / 2;
    m.position.set(-22 + 44 * hash(k + 1), y, -10 + 28 * hash(k + 2));
  });

  // lamps
  S.noseLamps.emissiveIntensity = 0.5 + 2 * p.kick;
  S.noseLight.intensity = (60 + 240 * p.kick) * (1 - p.implode);
  const danger = p.heat >= 0.55 ? 1 : 0;
  S.alarm.emissiveIntensity = 0.2 + 2.5 * p.hat * danger;
  S.alarmLight.intensity = 260 * p.hat * danger * (1 - p.implode);
  S.ports.emissiveIntensity = p.heat >= 1 ? 0.4 + 0.8 * p.hat : 1.0;
  S.prop.rotation.x = p.b * 2.5;

  // the hull: dents push in where they land, the implosion folds it
  S.sub.visible = p.implode < 1;
  deformHull(S, p);
  const f = 1 - 0.85 * p.implode;
  S.fittings.scale.set(f, f * (1 - 0.05 * p.creak), f * (1 - 0.05 * p.creak));

  // the pressure: arrows grow and redden with depth and shove in on every kick
  const pr = Math.min(1.25, d / 1000);
  const len = 0.6 + 1.5 * Math.min(1, pr);
  S.arrowMat.color.copy(pr < 0.5 ? lerpColor(C["c0cbdc"], C["feae34"], pr / 0.5) : lerpColor(C["feae34"], C["ff0044"], (pr - 0.5) / 0.5));
  S.arrowMat.emissive.copy(S.arrowMat.color);
  S.arrowMat.emissiveIntensity = 0.5 + 0.6 * p.kick;
  S.arrows.forEach((a) => {
    a.g.visible = p.implode <= 0;
    const gap = 0.5 + 0.6 * (1 - p.kick) - 0.25 * p.creak;
    a.g.position.copy(a.base).addScaledVector(a.dir, -gap);
    const shaft = a.g.getObjectByName("shaft")!;
    shaft.scale.set(1, len, 1);
    shaft.position.y = 1.0 + len / 2 - 0.5;
    const s = 0.8 + 0.5 * pr;
    a.g.scale.set(s, 1, s);
  });

  // the seams leak: open ones glow; each spurt sprays a burst of white out of its seam
  S.seams.forEach((m, k) => (m.visible = k < p.leakOpen));
  S.sprays.forEach((m) => (m.visible = false));
  p.leakHit.slice(0, 4).forEach(([seam, a], i) => {
    for (let k = 0; k < 6; k++) {
      const m = S.sprays[i * 6 + k];
      const ang = -0.6 + (k / 5) * 1.6;
      m.visible = true;
      const r = R + 0.3 + 4 * a;
      m.position.set(SEAM_X[seam] + (k - 2.5) * 0.15 * a, Math.sin(ang) * r + 2 * a * a, Math.cos(ang) * r);
      const s = 1 - 0.6 * a;
      m.scale.set(s, s, s);
    }
  });
  // bolts: each pops off the hull and tumbles away
  S.boltBits.forEach((m) => (m.visible = false));
  p.bolts.slice(0, 12).forEach(([x, side, a], i) => {
    const m = S.boltBits[i];
    m.visible = true;
    m.position.set(x + 1.5 * a, side > 0 ? 0.3 - 3 * a * a : R + 4 * a - 5 * a * a, side > 0 ? R + 6 * a : 0.5 + 2 * a);
    m.rotation.set(a * 9, a * 7, 0);
  });

  // the sonar ring: kept inside the picture (it fades before it reaches the words)
  S.ring.visible = p.ping < 1;
  const rr = 3 + 15 * p.ping;
  S.ring.scale.set(rr, rr, 1);
  S.ring.position.set(0, p.implode >= 1 ? 3 : 0, 0);
  S.ring.quaternion.copy(S.camera.quaternion);
  S.ringMat.opacity = 0.9 * (1 - p.ping) ** 1.5;

  // implosion: the hull pieces fly out, then sink in the dark
  const it = p.b >= 80 ? (p.b - 80) * 0.47 : -1;
  S.debris.forEach((dd) => {
    dd.m.visible = it >= 0 && it < 6;
    if (!dd.m.visible) return;
    const out = 1 - Math.exp(-4 * it);
    dd.m.position.set(dd.v.x * out, dd.v.y * out - 1.2 * it, dd.v.z * out);
    dd.m.rotation.set(dd.r.x * out, dd.r.y * out, 0);
  });
  // the bubbles rise from where the sub was
  S.bubbles.forEach((m) => (m.visible = false));
  p.bubbles.forEach(([i, a]) => {
    const m = S.bubbles[i];
    m.visible = true;
    m.position.set(-4 + 8 * hash(i + 3) + Math.sin(a * 6 + i) * 0.6, -1 + 20 * a, -2 + 4 * hash(i + 5));
  });
}
