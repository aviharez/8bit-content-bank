import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";
import {
  CABLE_X, CAR, FLOOR_Y, GOV, JAW_Y, LEVER_PIVOT, PIT, RAIL_X, ROPE_A, ROPE_B, ROPE_Z, SHAFT, SHEAVE, STRIPE,
} from "./geom";
export * from "./geom";

const hex = (i: number) => `#${PALETTE[i]}`;
function tex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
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
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const glowMat = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export type Cam = { pos: [number, number, number]; target: [number, number, number]; fov?: number };
export type Pose = {
  cam: { from: Cam; to: Cam; t: number };
  carY: number; // the car's floor
  cables: number[]; // per cable: 0 intact, 0..1 snapping (the ends whip apart), 1 snapped
  travel: number; // how far the red rope has run (its stripes move with it; it stops when the jaw grabs it)
  govAngle: number; // the governor wheel's turn (radians)
  weights: number; // 0 in (held by the spring) .. 1 swung out against the stop
  jaw: number; // 0 open .. 1 shut on the rope
  lever: number; // 0 flat .. 1 pulled up
  wedge: number; // 0 down .. 1 jammed up against the rails
  sparks: number; // 0..1, the burst under the car
  sparkSeed: number;
  lamp: number; // the car's interior light pulse (the kick)
  floorLit: number; // which landing lamp is lit (-1 none)
  warn: number; // the warning lamps at the top (hats)
  windows: number; // the tower's window glow (mids)
  carDark: number; // 0 lit .. 1 the car's light out (after the fall)
  rewind: number; // 0..1 the VHS rewind tint
  xray: number; // 0..1 the car's walls and the tower fade so only the safety chain shows (the slow-mo)
  hi?: number[]; // 0..1 per link of the chain (weights, jaw, lever, wedges): the recap lights each one up
  heat?: number; // 0..1 the wedges glow hot from the rails
};

export type LiftScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  car: THREE.Group; carLight: THREE.PointLight; carLamp: THREE.MeshStandardMaterial; passenger: THREE.Group;
  cablesUp: THREE.Mesh[]; cablesDown: THREE.Mesh[]; crosshead: THREE.Group;
  ropeA: THREE.Mesh; ropeB: THREE.Mesh; ropeTex: THREE.CanvasTexture[]; govWheel: THREE.Group; weights: THREE.Group[];
  spring: THREE.Mesh; jawL: THREE.Mesh; jawR: THREE.Mesh; jawMat: THREE.MeshStandardMaterial; stopMat: THREE.MeshStandardMaterial;
  lever: THREE.Group; leverMat: THREE.MeshStandardMaterial; rods: THREE.Mesh[]; wedges: THREE.Mesh[]; wedgeMat: THREE.MeshStandardMaterial;
  sparks: THREE.Mesh[]; floorLamps: THREE.MeshStandardMaterial[]; warnMats: THREE.MeshStandardMaterial[];
  weightMat: THREE.MeshStandardMaterial; windowMats: THREE.MeshStandardMaterial[]; pitWheel: THREE.Group; sheave: THREE.Group; ghost: THREE.MeshStandardMaterial[];
};

function wheel(r: number, spokes: number, rimColor: string, hubColor: string, axis: "z" | "x") {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.5, 24), mat(rimColor, { metalness: 0.4, roughness: 0.4 }));
  const groove = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.56, 24), mat(C["3a4466"]));
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.6, 24), mat(C["5a6988"], { metalness: 0.3 }));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, 0.8, 12), mat(hubColor));
  [disc, groove, inner, hub].forEach((m) => { if (axis === "z") m.rotation.x = Math.PI / 2; else m.rotation.z = Math.PI / 2; g.add(m); });
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    const s = box(0.22, r * 0.75, 0.66, mat(C["c0cbdc"]), 0, 0, 0);
    s.geometry.translate(0, r * 0.42, 0);
    if (axis === "z") s.rotation.z = a; else { s.rotation.x = a; s.rotation.y = Math.PI / 2; }
    g.add(s);
  }
  return g;
}

/** A blocky person standing in the car (feet at y = 0). */
function person() {
  const g = new THREE.Group();
  g.add(box(0.7, 2.6, 0.7, mat(C["262b44"]), -0.45, 1.3, 0));
  g.add(box(0.7, 2.6, 0.7, mat(C["262b44"]), 0.45, 1.3, 0));
  g.add(box(2.0, 2.8, 1.1, mat(C["feae34"]), 0, 4.0, 0)); // a yellow jacket
  g.add(box(0.55, 2.4, 0.6, mat(C["feae34"]), -1.3, 4.1, 0));
  g.add(box(0.55, 2.4, 0.6, mat(C["feae34"]), 1.3, 4.1, 0));
  g.add(box(1.3, 1.4, 1.2, mat(C["e4a672"]), 0, 6.1, 0));
  g.add(box(1.4, 0.5, 1.3, mat(C["3e2731"]), 0, 6.9, 0));
  g.add(box(0.2, 0.25, 0.05, mat(C["181425"]), -0.3, 6.2, 0.62));
  g.add(box(0.2, 0.25, 0.05, mat(C["181425"]), 0.3, 6.2, 0.62));
  return g;
}

export function buildScene(width: number, height: number): LiftScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 900);

  scene.add(new THREE.HemisphereLight(C["8b9bb4"], C["262b44"], 0.85));
  const key = new THREE.DirectionalLight(C["ffffff"], 1.0);
  key.position.set(50, 80, 70);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 70, bottom: -10, near: 1, far: 260 });
  scene.add(key);
  const fill = new THREE.PointLight(C["2ce8f5"], 300, 120, 1.6); // cool city light from the left
  fill.position.set(-40, 30, 40);
  scene.add(fill);

  // ---------------------------------------------------------------- the night city: sky glow, skyline, plaza
  const skyline = tex(256, 128, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 18; k++) {
      const x = Math.floor(hash(k) * 240), w = 14 + Math.floor(hash(k + 40) * 22), h = 30 + Math.floor(hash(k + 80) * 80);
      g.fillStyle = hex(k % 3 === 0 ? 23 : 24); g.fillRect(x, 128 - h, w, h);
      for (let wy = 128 - h + 4; wy < 124; wy += 6) for (let wx = x + 2; wx < x + w - 2; wx += 5) {
        if (hash(wx * 7 + wy * 13) > 0.62) { g.fillStyle = hex(hash(wx + wy) > 0.8 ? 18 : 10); g.fillRect(wx, wy, 2, 3); }
      }
    }
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(420, 210), new THREE.MeshBasicMaterial({ map: skyline }));
  sky.position.set(0, 60, -160);
  scene.add(sky);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), mat(C["262b44"], { roughness: 0.4 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.receiveShadow = true;
  scene.add(plaza);

  // ---------------------------------------------------------------- the tower behind the shaft: floors, windows
  const tower = new THREE.Group();
  scene.add(tower);
  tower.add(box(70, 56, 2, mat(C["3a4466"]), 4, 28, SHAFT.z0 - 2.2));
  const windowMats: THREE.MeshStandardMaterial[] = [glowMat(C["feae34"], 0.5), glowMat(C["2ce8f5"], 0.4), glowMat(C["f77622"], 0.45)];
  FLOOR_Y.forEach((fy, k) => {
    tower.add(box(70, 0.8, 3.4, mat(C["5a6988"]), 4, fy - 0.4, SHAFT.z0 - 1.6)); // the floor slab edge
    for (let j = 0; j < 12; j++) {
      const x = -29 + j * 5.6;
      if (x > SHAFT.x0 - 2 && x < SHAFT.x1 + 1) continue; // behind the shaft: the landing doors instead
      const lit = hash(k * 31 + j) > 0.35;
      tower.add(box(2.6, 3.4, 0.3, lit ? windowMats[(k + j) % 3] : mat(C["262b44"]), x, fy + 3.6, SHAFT.z0 - 1.05));
    }
    // the landing door behind the shaft, and its lamp (lit as the car passes)
    tower.add(box(5.2, 7.0, 0.3, mat(C["8b9bb4"], { metalness: 0.5, roughness: 0.3 }), 0, fy + 3.5, SHAFT.z0 - 1.0));
    tower.add(box(0.2, 7.0, 0.32, mat(C["3a4466"]), 0, fy + 3.5, SHAFT.z0 - 0.95));
  });
  const floorLamps = FLOOR_Y.map((fy) => {
    const m = glowMat(C["63c74d"], 0.2);
    tower.add(box(1.4, 0.7, 0.4, m, 3.6, fy + 7.6, SHAFT.z0 - 0.9));
    return m;
  });
  tower.add(box(70, 3, 3.4, mat(C["5a6988"]), 4, 55.5, SHAFT.z0 - 1.6)); // the roof edge

  // ---------------------------------------------------------------- the shaft: steel frame, glass, rails
  const steel = mat(C["5a6988"], { metalness: 0.5, roughness: 0.4, transparent: true });
  const shaft = new THREE.Group();
  scene.add(shaft);
  for (const x of [SHAFT.x0, SHAFT.x1]) for (const z of [SHAFT.z0, SHAFT.z1]) shaft.add(box(0.7, SHAFT.top + 6, 0.7, steel, x, (SHAFT.top + 6) / 2, z));
  for (const y of [0.4, ...FLOOR_Y.map((f) => f - 0.4), SHAFT.top]) {
    shaft.add(box(SHAFT.x1 - SHAFT.x0, 0.5, 0.5, steel, (SHAFT.x0 + SHAFT.x1) / 2, y, SHAFT.z1));
    shaft.add(box(0.5, 0.5, SHAFT.z1 - SHAFT.z0, steel, SHAFT.x0, y, 0));
  }
  const glass = new THREE.MeshStandardMaterial({ color: C["2ce8f5"], transparent: true, opacity: 0.07, roughness: 0.1, depthWrite: false });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(SHAFT.x1 - SHAFT.x0, SHAFT.top), glass);
  front.position.set((SHAFT.x0 + SHAFT.x1) / 2, SHAFT.top / 2, SHAFT.z1);
  shaft.add(front);
  // the rails: a flange on the outside, the blade pointing at the car (the wedges grip the blade's two faces)
  for (const s of [-1, 1]) {
    shaft.add(box(0.4, SHAFT.top, 1.8, mat(C["8b9bb4"], { metalness: 0.6, roughness: 0.3 }), s * (RAIL_X + 0.6), SHAFT.top / 2, 0));
    shaft.add(box(1.0, SHAFT.top, 0.36, mat(C["c0cbdc"], { metalness: 0.7, roughness: 0.25 }), s * RAIL_X, SHAFT.top / 2, 0));
    for (const y of [6, 16, 26, 36]) shaft.add(box(1.2, 0.6, 2.6, steel, s * (RAIL_X + 1.0), y, -0.6)); // brackets
  }

  // ---------------------------------------------------------------- the machine room on top (open front)
  const room = new THREE.Group();
  scene.add(room);
  room.add(box(SHAFT.x1 - SHAFT.x0 + 1, 0.8, SHAFT.z1 - SHAFT.z0 + 1, mat(C["3a4466"]), (SHAFT.x0 + SHAFT.x1) / 2, SHAFT.top + 0.2, 0));
  room.add(box(SHAFT.x1 - SHAFT.x0 + 1, 0.8, SHAFT.z1 - SHAFT.z0 + 1, mat(C["3a4466"]), (SHAFT.x0 + SHAFT.x1) / 2, SHAFT.top + 9.2, 0));
  room.add(box(SHAFT.x1 - SHAFT.x0 + 1, 9.0, 0.4, mat(C["262b44"]), (SHAFT.x0 + SHAFT.x1) / 2, SHAFT.top + 4.7, SHAFT.z0));
  const warnMats = [glowMat(C["f77622"], 0.3), glowMat(C["f77622"], 0.3)];
  room.add(box(1.0, 0.7, 1.0, warnMats[0], SHAFT.x0 + 1, SHAFT.top + 10, SHAFT.z1 - 0.5));
  room.add(box(1.0, 0.7, 1.0, warnMats[1], SHAFT.x1 - 1, SHAFT.top + 10, SHAFT.z1 - 0.5));
  // the motor and its sheave (the cables hang off the sheave's front edge)
  room.add(box(4.6, 3.2, 3.2, mat(C["124e89"], { metalness: 0.3 }), -4.6, SHEAVE.y - 0.4, SHEAVE.z - 0.6));
  room.add(box(1.6, 1.8, 1.8, mat(C["3a4466"]), -2.6, SHEAVE.y, SHEAVE.z));
  const sheave = wheel(SHEAVE.r, 5, C["8b9bb4"], C["feae34"], "x");
  sheave.scale.set(8, 1, 1);
  sheave.position.set(0, SHEAVE.y, SHEAVE.z);
  room.add(sheave);

  // the governor: wheel + two weights + spring, a stop ring around it, and the jaw under it on run A
  const govWheel = new THREE.Group();
  govWheel.position.set(GOV.x, GOV.y, ROPE_Z);
  room.add(govWheel);
  govWheel.add(wheel(GOV.r, 4, C["8b9bb4"], C["c0cbdc"], "z"));
  const weights: THREE.Group[] = [];
  const wMat = glowMat(C["feae34"], 0.55);
  for (const rot of [0, Math.PI]) {
    const holder = new THREE.Group(); // one weight; the other is the same turned half way round
    holder.rotation.z = rot;
    govWheel.add(holder);
    const w = new THREE.Group(); // pivots at (1.0, -0.6); the arm runs up along the rim to a heavy head
    w.position.set(1.0, -0.6, 0.5);
    w.add(box(0.32, 1.7, 0.3, wMat, 0, 0.85, 0));
    w.add(box(0.8, 0.8, 0.45, wMat, 0.1, 1.75, 0));
    w.add(box(0.34, 0.34, 0.5, mat(C["181425"]), 0, 0, 0.05));
    holder.add(w);
    weights.push(w);
  }
  const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6), mat(C["c0cbdc"]));
  spring.visible = false;
  govWheel.add(spring);
  const stopMat = mat(C["3a4466"], { metalness: 0.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(GOV.r + 0.75, 0.22, 6, 28), stopMat);
  ring.position.set(GOV.x, GOV.y, ROPE_Z + 0.5);
  room.add(ring);
  for (let k = 0; k < 6; k++) { // the stop's teeth (dogs), pointing in
    const a = (k / 6) * Math.PI * 2 + 0.5;
    const t = box(0.7, 0.5, 0.5, stopMat, GOV.x + Math.cos(a) * (GOV.r + 0.5), GOV.y + Math.sin(a) * (GOV.r + 0.5), ROPE_Z + 0.5);
    t.rotation.z = a;
    room.add(t);
  }
  room.add(box(0.5, 2.8, 0.5, steel, GOV.x, GOV.y - 2.0, ROPE_Z - 0.8)); // the governor's stand
  const jawMat = mat(C["3a4466"], { metalness: 0.5 });
  const jawL = box(0.6, 1.4, 0.9, jawMat, ROPE_A - 0.6, JAW_Y, ROPE_Z);
  const jawR = box(0.6, 1.4, 0.9, jawMat, ROPE_A + 0.6, JAW_Y, ROPE_Z);
  room.add(jawL, jawR);
  room.add(box(2.4, 0.4, 1.0, steel, ROPE_A, JAW_Y + 0.9, ROPE_Z));

  // the pit pulley (it keeps the red rope tight)
  const pitWheel = wheel(PIT.r, 4, C["8b9bb4"], C["c0cbdc"], "z");
  pitWheel.position.set(PIT.x, PIT.y, ROPE_Z);
  scene.add(pitWheel);
  scene.add(box(0.5, 1.2, 0.5, steel, PIT.x, PIT.y - 1.0, ROPE_Z - 0.6));

  // the red rope: two straight runs (A clamped to the car's lever, B free), with white stripes that move as it runs
  const ropeTex: THREE.CanvasTexture[] = [];
  const ropeMat = () => {
    const t = tex(4, 16, (g) => { g.fillStyle = hex(26); g.fillRect(0, 0, 4, 16); g.fillStyle = hex(19); g.fillRect(0, 0, 4, 4); });
    ropeTex.push(t);
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 0.55 });
  };
  const ropeLen = GOV.y - PIT.y;
  const ropeA = box(0.3, ropeLen, 0.3, ropeMat(), ROPE_A, (GOV.y + PIT.y) / 2, ROPE_Z);
  const ropeB = box(0.3, ropeLen, 0.3, ropeMat(), ROPE_B, (GOV.y + PIT.y) / 2, ROPE_Z);
  ropeTex.forEach((t) => t.repeat.set(1, ropeLen / STRIPE));
  scene.add(ropeA, ropeB);
  // the rope's wraps round the wheels (static half tori)
  for (const [y, rot] of [[GOV.y, 0], [PIT.y, Math.PI]] as const) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(GOV.r, 0.15, 5, 20, Math.PI), glowMat(C["ff0044"], 0.4));
    wrap.position.set(GOV.x, y, ROPE_Z);
    wrap.rotation.z = rot;
    scene.add(wrap);
  }

  // ---------------------------------------------------------------- the car
  const car = new THREE.Group();
  scene.add(car);
  const panel = mat(C["c0cbdc"], { roughness: 0.5, transparent: true });
  const trim = mat(C["8b9bb4"], { metalness: 0.4, transparent: true });
  const floorM = mat(C["5a6988"], { transparent: true });
  const ghost = [panel, trim, floorM, steel];
  car.add(box(CAR.w, 0.5, CAR.d, floorM, 0, -0.25, 0)); // floor
  car.add(box(CAR.w, 0.6, CAR.d, trim, 0, CAR.h + 0.3, 0)); // roof
  car.add(box(CAR.w, CAR.h, 0.3, panel, 0, CAR.h / 2, -CAR.d / 2)); // back
  car.add(box(0.3, CAR.h, CAR.d, panel, -CAR.w / 2, CAR.h / 2, 0)); // left
  car.add(box(0.3, CAR.h, CAR.d, panel, CAR.w / 2, CAR.h / 2, 0)); // right
  for (const x of [-CAR.w / 2, CAR.w / 2]) car.add(box(0.45, CAR.h, 0.45, trim, x, CAR.h / 2, CAR.d / 2)); // front posts
  car.add(box(CAR.w, 0.45, 0.45, trim, 0, 1.0, CAR.d / 2)); // a hand rail
  const carGlass = new THREE.MeshStandardMaterial({ color: C["2ce8f5"], transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false });
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(CAR.w, CAR.h), carGlass);
  fg.position.set(0, CAR.h / 2, CAR.d / 2);
  car.add(fg);
  const carLamp = glowMat(C["fee761"], 1.0);
  car.add(box(5, 0.25, 2.2, carLamp, 0, CAR.h - 0.2, 0)); // the ceiling lamp
  const carLight = new THREE.PointLight(C["feae34"], 60, 16, 1.4);
  carLight.position.set(0, CAR.h - 1.2, 1);
  car.add(carLight);
  const passenger = person();
  passenger.position.set(-1.0, 0, 0.3);
  passenger.rotation.y = 0.35;
  car.add(passenger);
  // guide shoes on the rails, top and bottom
  for (const s of [-1, 1]) for (const y of [0.4, CAR.h - 0.2]) car.add(box(1.2, 0.8, 1.2, mat(C["3a4466"]), s * (CAR.w / 2 + 0.55), y, 0));
  // the crosshead the cables hang from
  const crosshead = new THREE.Group();
  crosshead.add(box(5.2, 0.7, 1.2, mat(C["3a4466"]), 0, CAR.h + 1.0, 0));
  crosshead.add(box(0.5, 1.0, 0.5, trim, -2.2, CAR.h + 0.6, 0));
  crosshead.add(box(0.5, 1.0, 0.5, trim, 2.2, CAR.h + 0.6, 0));
  car.add(crosshead);
  // the safety gear: under each side a housing round the rail blade, two yellow wedges in it, a rod up to the lever
  const wedgeMat = glowMat(C["feae34"], 0.35);
  const wedges: THREE.Mesh[] = [];
  const rods: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    car.add(box(1.0, 1.3, 1.6, mat(C["262b44"]), s * RAIL_X, -0.9, -0.95)); // the housing's back half
    car.add(box(Math.abs(RAIL_X) - CAR.w / 2 + 0.5, 0.5, 1.6, mat(C["262b44"]), s * (CAR.w / 2 + 0.4), -0.3, 0)); // bracket
    for (const z of [-0.42, 0.42]) {
      const w = box(1.1, 1.9, 0.5, wedgeMat, s * RAIL_X, -1.9, z);
      car.add(w);
      wedges.push(w);
    }
    const rod = box(0.5, CAR.h + 1.3, 0.5, glowMat(C["fee761"], 0.5), s * (CAR.w / 2 + 0.35), CAR.h / 2 - 1.0, 1.3);
    car.add(rod);
    rods.push(rod);
  }
  car.add(box(CAR.w + 1.0, 0.45, 0.45, glowMat(C["fee761"], 0.5), 0, CAR.h + 0.35, 1.3)); // the cross bar linking both rods
  // the lever on the roof: pivots at LEVER_PIVOT, its far end is clamped to the red rope (run A)
  const leverMat = glowMat(C["ff0044"], 0.3);
  const lever = new THREE.Group();
  lever.position.set(LEVER_PIVOT.x, LEVER_PIVOT.dy, 1.3);
  const arm = box(ROPE_A - LEVER_PIVOT.x + 0.4, 0.8, 0.7, leverMat, 0, 0, 0);
  arm.geometry.translate((ROPE_A - LEVER_PIVOT.x) / 2, 0, 0);
  lever.add(arm);
  lever.add(box(0.8, 0.8, 0.8, mat(C["181425"]), ROPE_A - LEVER_PIVOT.x, 0, ROPE_Z - 1.3)); // the rope clamp
  lever.add(box(0.5, 0.5, 0.6, mat(C["181425"]), 0, 0, 0));
  car.add(lever);
  car.add(box(0.6, 0.9, 0.6, mat(C["3a4466"]), LEVER_PIVOT.x, CAR.h + 0.2, 1.3)); // the lever's post

  // the cables: per cable an upper part (from the sheave down) and a lower part (from the crosshead up)
  const cableMat = mat(C["8b9bb4"], { metalness: 0.6, roughness: 0.3 });
  const cablesUp = CABLE_X.map((x) => { const m = box(0.22, 1, 0.22, cableMat, x, 0, 0); scene.add(m); return m; });
  const cablesDown = CABLE_X.map((x) => { const m = box(0.22, 1, 0.22, cableMat, x, 0, 0); scene.add(m); return m; });

  // sparks: small glowing bits under the car's wedges
  const sparkMats = [glowMat(C["fee761"], 1.6), glowMat(C["f77622"], 1.4), glowMat(C["ffffff"], 1.6)];
  const sparks = Array.from({ length: 28 }, (_, k) => { const m = box(0.3, 0.3, 0.3, sparkMats[k % 3], 0, 0, 0); m.castShadow = false; scene.add(m); return m; });

  return {
    renderer, scene, camera, car, carLight, carLamp, passenger, cablesUp, cablesDown, crosshead, ropeA, ropeB, ropeTex, govWheel,
    weights, spring, jawL, jawR, jawMat, stopMat, lever, leverMat, rods, wedges, wedgeMat, sparks, floorLamps, warnMats,
    windowMats, pitWheel, sheave, ghost, weightMat: wMat,
  };
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function setSpan(m: THREE.Mesh, x: number, y0: number, y1: number, z: number, lean = 0) {
  const len = Math.max(0.01, Math.abs(y1 - y0));
  m.visible = len > 0.05;
  m.scale.set(1, len, 1);
  m.position.set(x + lean / 2, (y0 + y1) / 2, z);
  m.rotation.z = Math.atan2(-lean, len);
}

export function applyPose(S: LiftScene, p: Pose) {
  const { from, to, t } = p.cam;
  S.camera.fov = mix(from.fov ?? 34, to.fov ?? 34, t);
  S.camera.position.set(mix(from.pos[0], to.pos[0], t), mix(from.pos[1], to.pos[1], t), mix(from.pos[2], to.pos[2], t));
  S.camera.lookAt(mix(from.target[0], to.target[0], t), mix(from.target[1], to.target[1], t), mix(from.target[2], to.target[2], t));
  S.camera.updateProjectionMatrix();

  S.car.position.y = p.carY;
  const lit = 1 - p.carDark;
  S.carLamp.emissiveIntensity = (0.6 + 0.8 * p.lamp) * lit + 0.05;
  S.carLight.intensity = (40 + 50 * p.lamp) * lit;

  // cables: intact = sheave to crosshead; snapping = the two ends spring apart; snapped = a stub up top, slack below
  const top = SHEAVE.y - SHEAVE.r * 0.2, head = p.carY + CAR.h + 1.3;
  p.cables.forEach((c, i) => {
    const x = CABLE_X[i];
    if (c <= 0) { setSpan(S.cablesUp[i], x, head, top, 0); S.cablesDown[i].visible = false; return; }
    const mid = mix(head, top, 0.55);
    const gap = 0.6 + 5 * Math.min(1, c);
    setSpan(S.cablesUp[i], x, Math.min(top - 1, mid + gap), top, 0, (i % 2 ? 1 : -1) * 0.8 * Math.min(1, c));
    setSpan(S.cablesDown[i], x, head, Math.max(head + 0.6, mix(mid - gap, head + 1.6, Math.min(1, c))), 0, (i % 2 ? -1 : 1) * 1.6 * Math.min(1, c));
  });

  // the red rope's stripes run with the travel (run A down when the car goes down, run B up)
  S.ropeTex[0].offset.y = p.travel / STRIPE;
  S.ropeTex[1].offset.y = -p.travel / STRIPE;
  S.govWheel.rotation.z = p.govAngle;
  S.pitWheel.rotation.z = -p.govAngle;
  S.sheave.rotation.x = -(p.carY - FLOOR_Y[0]) / SHEAVE.r;
  // the weights swing out about their pivots; the spring stretches between them
  S.weights.forEach((w) => { w.rotation.z = -p.weights * 0.95; });
  S.stopMat.emissive = new THREE.Color(C["ff0044"]);
  S.stopMat.emissiveIntensity = 0.12 * p.jaw;
  // the jaw closes on run A
  const gapJ = mix(0.6, 0.32, p.jaw);
  S.jawL.position.x = ROPE_A - gapJ;
  S.jawR.position.x = ROPE_A + gapJ;
  S.jawMat.emissive = new THREE.Color(C["feae34"]);
  const hi = p.hi ?? [0, 0, 0, 0];
  S.weightMat.emissiveIntensity = 0.55 + 1.6 * hi[0];
  S.jawMat.emissiveIntensity = 0.7 * p.jaw + 1.4 * hi[1];
  // lever up, rods up, wedges up
  S.lever.rotation.z = p.lever * 0.42;
  S.leverMat.emissiveIntensity = 0.3 + 0.8 * p.lever + 1.4 * hi[2];
  S.rods.forEach((r) => { r.position.y = CAR.h / 2 - 1.0 + p.wedge * 0.9; });
  S.wedges.forEach((w) => { w.position.y = -1.9 + p.wedge * 0.9; });
  S.wedgeMat.emissiveIntensity = 0.15 + 0.7 * p.wedge + 1.2 * (p.heat ?? 0) + 1.4 * hi[3];

  // sparks: a fan under each wedge, falling as they fly
  S.sparks.forEach((m, k) => {
    m.visible = p.sparks > 0.02;
    if (!m.visible) return;
    const s = k % 2 ? 1 : -1;
    const r = hash(k * 3.1 + p.sparkSeed), r2 = hash(k * 7.7 + p.sparkSeed * 1.3), r3 = hash(k * 1.9 + p.sparkSeed * 0.7);
    const d = (0.4 + 2.6 * r) * (0.5 + p.sparks);
    m.position.set(s * (RAIL_X + (r2 - 0.5) * 2.4), p.carY - 2.2 - d * 0.9 + (r3 - 0.3) * 1.2, 0.4 + r2 * 2.0);
    const sc = 0.5 + p.sparks;
    m.scale.set(sc, sc, sc);
  });

  S.floorLamps.forEach((m, k) => { m.emissiveIntensity = k === p.floorLit ? 1.4 : 0.15; });
  S.warnMats.forEach((m) => { m.emissiveIntensity = 0.25 + 1.4 * p.warn; });
  S.windowMats.forEach((m) => { m.emissiveIntensity = (0.6 + 0.6 * p.windows) * (1 - 0.8 * p.xray); });
  S.ghost.forEach((m) => { m.opacity = 1 - 0.82 * p.xray; m.depthWrite = p.xray < 0.5; });
}

export function project(S: LiftScene, v: readonly [number, number, number], w: number, h: number): [number, number] {
  const q = new THREE.Vector3(...v).project(S.camera);
  return [Math.round(((q.x + 1) / 2) * w), Math.round(((1 - q.y) / 2) * h)];
}
