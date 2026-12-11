import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";

// World units: x right, y up, z toward the camera. A baggage-claim carousel runs along x (belt top at y = 0); a red
// hard-shell suitcase stands on it, turned so its right side panel faces the camera at 3/4. The zip seam runs up the
// middle of that side panel (front shell meets back shell). The built-in TSA-style lock sits across the seam near the
// top: a module set into the shell, 4 thumbwheels in a row, a release button on top, and two slots on its top edge
// that the two zip pulls' tabs plug into.
// The lock is built in its own frame ("lock space": x along the wheel row, y up, z out of the side panel) and is a
// child of the suitcase; close-up cameras are given in lock space.
export const CASE = { w: 26, h: 40, z0: -12, z1: 12, turn: -0.95 };
export const LOCK_AT = { y: 31 }; // module centre on the side panel, on the seam
export const BODY = { w: 12.6, h: 6.2, d: 3.0 };
export const WHEEL_R = 1.35, WHEEL_L = 1.6, PITCH = 2.3, PITCH_OPEN = 3.2;
export const SLEEVE_R = 1.0, SLEEVE_L = 0.55;
export const SLOT_X = [-2.4, -0.6]; // the two pull slots on the module's top edge (lock space x)
// wheel spin (about x) that brings digit 0 to the front, and the direction digits count; checked on the stills
let DIGIT0 = 0, DIGIT_SIGN = 1;
const DIGIT_TURN = Math.PI / 2;
export const setDigitCalibration = (zero: number, sign: number) => { DIGIT0 = zero; DIGIT_SIGN = sign; };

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
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
}

export type Wheel = { group: THREE.Group; spin: THREE.Group };
export type LuggageScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  lock: THREE.Group; shellFront: THREE.Group; shellBack: THREE.Mesh; screws: THREE.Mesh[];
  wheels: Wheel[]; bar: THREE.Group; teeth: THREE.MeshStandardMaterial[]; pulls: THREE.Group[]; button: THREE.Mesh; barSpring: THREE.Mesh;
  tabSprings: THREE.Mesh[]; suitcase: THREE.Group; ledMat: THREE.MeshStandardMaterial; beacon: THREE.PointLight;
  lampMat: THREE.MeshStandardMaterial; markerMat: THREE.MeshStandardMaterial; signMat: THREE.MeshStandardMaterial;
  lid: THREE.Group; gaps: THREE.Mesh[]; clothes: THREE.Mesh[];
};

function helix(r: number, h: number, turns: number, wire: number, m: THREE.Material) {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= turns * 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, (k / (turns * 16)) * h, Math.sin(a) * r));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 16, wire, 5, false), m);
}

export function buildScene(width: number, height: number): LuggageScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 600);

  scene.add(new THREE.HemisphereLight(C["8b9bb4"], C["262b44"], 1.0));
  const key = new THREE.DirectionalLight(C["ffffff"], 1.5);
  key.position.set(30, 70, 60);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -30, near: 1, far: 220 });
  scene.add(key);
  const fill = new THREE.PointLight(C["2ce8f5"], 90, 90, 1.3); // cool spill from the belt's LED strip
  fill.position.set(-10, 6, 30);
  scene.add(fill);
  const front = new THREE.PointLight(C["ead4aa"], 45, 50, 1.6); // the lock's key light
  front.position.set(8, 40, 30);
  scene.add(front);

  // ---------------------------------------------------------------- hall: tiled floor, back wall, sign, board, beacon
  const tiles = tex(32, 32, (g) => {
    g.fillStyle = hex(24); g.fillRect(0, 0, 32, 32);
    g.fillStyle = hex(23); g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32);
  }, 20, 20);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.4 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -7;
  floor.receiveShadow = true;
  scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), mat(C["262b44"], { roughness: 0.9 }));
  wall.position.set(0, 60, -70);
  scene.add(wall);
  // the BELT 4 sign: a lit box over the carousel
  const signTex = tex(128, 32, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 128, 32);
    g.fillStyle = hex(11); g.font = '16px "Press Start 2P"'; g.textBaseline = "middle"; g.textAlign = "center";
    g.fillText("BELT 4", 64, 17);
  });
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 1.0 });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(44, 11, 2), [mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), signMat, mat(C["3a4466"])]);
  sign.position.set(-4, 58, -34);
  scene.add(sign);
  const signLight = new THREE.PointLight(C["fee761"], 60, 60, 1.3);
  signLight.position.set(-4, 52, -26);
  scene.add(signLight);
  // the arrivals board: dark panel, amber rows
  const boardTex = tex(96, 64, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 96, 64);
    g.font = '8px "Press Start 2P"'; g.textBaseline = "top";
    const rows = ["SQ 128 LANDED", "WV 404 BELT 4", "LB 777 BELT 2", "CL 909 DELAY", "PX 360 LANDED"];
    rows.forEach((r, i) => { g.fillStyle = i === 1 ? hex(11) : hex(9); g.fillText(r, 3, 4 + i * 12); });
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshStandardMaterial({ map: boardTex, emissiveMap: boardTex, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 0.9 }));
  board.position.set(40, 40, -60);
  scene.add(board);
  // the amber beacon on a post at the belt's mouth
  const post = box(1.6, 50, 1.6, mat(C["5a6988"]), 19, 18, -8);
  scene.add(post);
  const lampMat = glowMat(C["f77622"], 1.3);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.4, 10), lampMat);
  lamp.position.set(19, 44, -8);
  scene.add(lamp);
  const beacon = new THREE.PointLight(C["f77622"], 70, 60, 1.3);
  beacon.position.set(19, 44, -3);
  scene.add(beacon);
  // the belt mouth (rubber flaps) in the back
  const mouth = box(40, 24, 6, mat(C["3a4466"]), -70, 9, -10);
  scene.add(mouth);
  for (let k = 0; k < 8; k++) scene.add(box(4.4, 16, 0.4, mat(C["181425"]), -86 + k * 4.6 + 2, 5, -6.8));

  // ---------------------------------------------------------------- the carousel: steel plates, rubber edge, LED strip
  const plateTex = tex(32, 32, (g) => {
    g.fillStyle = hex(21); g.fillRect(0, 0, 32, 32);
    g.fillStyle = hex(22); g.fillRect(30, 0, 2, 32);
    g.fillStyle = hex(20); g.fillRect(0, 0, 30, 1);
  }, 24, 1);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(200, 2, 30), [mat(C["5a6988"]), mat(C["5a6988"]),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.3 }), mat(C["5a6988"]), mat(C["3a4466"]), mat(C["3a4466"])]);
  belt.position.set(0, -1, 0);
  belt.receiveShadow = true;
  scene.add(belt);
  scene.add(box(200, 5, 2, mat(C["181425"], { roughness: 0.9 }), 0, -3.5, 16));
  const ledMat = glowMat(C["2ce8f5"], 1.4);
  const led = new THREE.Mesh(new THREE.BoxGeometry(200, 0.8, 0.4), ledMat);
  led.position.set(0, -4.2, 17.1);
  scene.add(led);
  scene.add(box(200, 3, 30, mat(C["262b44"]), 0, -5.5, 0));

  // neighbour bags further along the belt, a neon stripe along the wall, light pools on the floor
  const bag = (x: number, z: number, w: number, h: number, d: number, col: string, ry: number) => {
    const b = box(w, h, d, mat(col, { roughness: 0.7 }), x, h / 2, z);
    b.rotation.y = ry;
    scene.add(b);
    scene.add(box(w * 0.4, 1.2, 2, mat(C["181425"]), x, h + 0.8, z));
  };
  bag(-42, -2, 26, 14, 18, C["0099db"], 0.25);
  bag(-26, 8, 14, 9, 10, C["feae34"], -0.4);
  bag(44, 0, 22, 30, 12, C["3e8948"], -0.3);
  bag(70, -4, 26, 12, 18, C["68386c"], 0.2);
  const neon = new THREE.Mesh(new THREE.BoxGeometry(260, 1.2, 0.6), glowMat(C["b55088"], 1.4));
  neon.position.set(0, 30, -68);
  scene.add(neon);
  const neonLight = new THREE.PointLight(C["b55088"], 70, 80, 1.2);
  neonLight.position.set(-20, 30, -55);
  scene.add(neonLight);
  for (const [px, pz] of [[-30, 30], [30, 34]]) {
    const pool = new THREE.PointLight(C["ead4aa"], 60, 40, 1.5);
    pool.position.set(px, 10, pz);
    scene.add(pool);
  }

  // ---------------------------------------------------------------- the suitcase: ribbed red shell, zip seam, handle
  const suitcase = new THREE.Group();
  suitcase.rotation.y = CASE.turn;
  scene.add(suitcase);
  const ribs = tex(32, 32, (g) => {
    g.fillStyle = hex(8); g.fillRect(0, 0, 32, 32);
    g.fillStyle = hex(7); g.fillRect(0, 0, 3, 32); g.fillRect(16, 0, 3, 32);
    g.fillStyle = hex(29); g.fillRect(4, 0, 1, 32);
  }, 4, 1);
  const shellMat = new THREE.MeshStandardMaterial({ map: ribs, roughness: 0.75 });
  const sideMat = new THREE.MeshStandardMaterial({ color: C["e43b44"], roughness: 0.75 });
  const topMat = mat(C["a22633"], { roughness: 0.7 });
  // a hollow case in two shells: the back shell (z < 0) stays, the front shell (the lid, z > 0) swings open about a
  // hinge on the far (-x) side; lined inside
  const lining = mat(C["124e89"], { roughness: 0.9 });
  const WT = 0.6, D = CASE.z1; // wall thickness, shell depth
  const shell = (sgn: number) => {
    const g = new THREE.Group();
    const face = sgn > 0 ? [shellMat, lining] : [lining, shellMat]; // +z / -z faces of the big wall
    g.add(new THREE.Mesh(new THREE.BoxGeometry(CASE.w, CASE.h, WT), [sideMat, sideMat, topMat, topMat, ...face]));
    g.children[0].position.set(0, CASE.h / 2, sgn * (D - WT / 2));
    g.add(box(WT, CASE.h, D, sideMat, CASE.w / 2 - WT / 2, CASE.h / 2, (sgn * D) / 2));
    g.add(box(WT, CASE.h, D, sideMat, -CASE.w / 2 + WT / 2, CASE.h / 2, (sgn * D) / 2));
    g.add(box(CASE.w, WT, D, topMat, 0, CASE.h - WT / 2, (sgn * D) / 2));
    g.add(box(CASE.w, WT, D, topMat, 0, WT / 2, (sgn * D) / 2));
    g.children.forEach((c) => { c.castShadow = c.receiveShadow = true; });
    return g;
  };
  suitcase.add(shell(-1));
  const lid = new THREE.Group(); // pivot on the hinge line (x = -w/2, z = 0)
  lid.position.set(-CASE.w / 2, 0, 0);
  suitcase.add(lid);
  const frontShell = shell(1);
  frontShell.position.x = CASE.w / 2;
  lid.add(frontShell);
  // the opened zip: a lit strip of lining showing along the seam behind each pull (up and over the top; down the side)
  const gapMat = glowMat(C["fee761"], 0.6);
  const gaps = [box(1.0, 1, 1.0, gapMat), box(1, 1.0, 1.0, gapMat), box(1.0, 1, 1.0, gapMat)];
  gaps.forEach((g) => { g.visible = false; suitcase.add(g); });
  // what is packed: folded shirts, a sweater, rolled socks, a cap, a towel; flying out when the lid bursts
  const CLOTHES: [number, number, number, string][] = [
    [10, 1.6, 7, C["feae34"]], [10, 1.6, 7, C["0099db"]], [11, 2.2, 8, C["b55088"]], [3, 3, 3, C["ffffff"]], [3, 3, 3, C["63c74d"]],
    [9, 1.4, 6, C["f77622"]], [8, 2.6, 6, C["2ce8f5"]], [10, 1.6, 7, C["e43b44"]], [3, 3, 3, C["fee761"]], [12, 1.2, 8, C["c0cbdc"]],
    [9, 1.4, 6, C["68386c"]], [6, 3, 6, C["3e8948"]],
  ];
  const clothes = CLOTHES.map(([w, h, d, col]) => {
    const m = box(w, h, d, mat(col, { roughness: 0.85 }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  // the zip seam: a dark toothed band up the middle of the side panel and over the top (front shell meets back shell)
  const zipTex = (rx: number, ry: number) => tex(8, 8, (g) => { g.fillStyle = hex(24); g.fillRect(0, 0, 8, 8); g.fillStyle = hex(21); g.fillRect(2, 0, 2, 4); g.fillRect(4, 4, 2, 4); }, rx, ry);
  const zipSide = new THREE.Mesh(new THREE.PlaneGeometry(1.3, CASE.h - 2), new THREE.MeshStandardMaterial({ map: zipTex(1, 40), roughness: 0.6 }));
  zipSide.rotation.y = Math.PI / 2;
  zipSide.position.set(CASE.w / 2 + 0.04, CASE.h / 2, 0);
  suitcase.add(zipSide);
  const zipTop = new THREE.Mesh(new THREE.PlaneGeometry(CASE.w, 1.3), new THREE.MeshStandardMaterial({ map: zipTex(26, 1), roughness: 0.6 }));
  zipTop.rotation.x = -Math.PI / 2;
  zipTop.position.set(0, CASE.h + 0.04, 0);
  suitcase.add(zipTop);
  // corner guards and the handle on top
  const handleMat = mat(C["181425"], { roughness: 0.8 });
  suitcase.add(box(12, 1.4, 3, handleMat, 0, CASE.h + 2.4, -6), box(1.4, 3, 3, handleMat, -5.3, CASE.h + 1, -6), box(1.4, 3, 3, handleMat, 5.3, CASE.h + 1, -6));
  for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) suitcase.add(box(2, 2.4, 2, handleMat, cx * (CASE.w / 2 - 0.6), 1.2, cz * (CASE.z1 - 0.6)));

  // ---------------------------------------------------------------- the built-in lock (lock space, see the top)
  const lock = new THREE.Group();
  lock.position.set(CASE.w / 2 + 0.2, LOCK_AT.y, 0);
  lock.rotation.y = Math.PI / 2; // lock-space +z = out of the side panel
  suitcase.add(lock);
  const AX_Y = -0.7; // the axle
  // the recess in the shell (dark) and the module's back half
  const shellBack = box(BODY.w + 0.8, BODY.h + 0.8, 0.2, mat(C["262b44"], { roughness: 0.9 }), 0, 0, -0.12);
  lock.add(shellBack);
  // front shell: the module's black face plate, a window over the wheels, slots on top, the button's guide
  const shellFront = new THREE.Group();
  lock.add(shellFront);
  const plate = mat(C["262b44"], { roughness: 0.45, metalness: 0.2 });
  const fz = 0.3, fd = BODY.d - 0.6;
  const winX0 = -5.6, winX1 = 3.6, winY0 = AX_Y - 0.55, winY1 = AX_Y + 0.55;
  const slab = (x0: number, x1: number, y0: number, y1: number, m: THREE.Material = plate) => shellFront.add(box(x1 - x0, y1 - y0, fd, m, (x0 + x1) / 2, (y0 + y1) / 2, fz));
  const L = -BODY.w / 2, R = BODY.w / 2, B = -BODY.h / 2, T = BODY.h / 2;
  slab(L, R, winY1, T); slab(L, R, B, winY0); slab(L, winX0, winY0, winY1); slab(winX1, R, winY0, winY1);
  for (let k = 1; k < 4; k++) shellFront.add(box(0.3, winY1 - winY0, fd * 0.9, plate, winX0 + k * PITCH, AX_Y, fz));
  const markerMat = glowMat(C["fee761"], 0.8);
  shellFront.add(box(winX1 - winX0, 0.22, 0.2, markerMat, (winX0 + winX1) / 2, winY1 + 0.25, fz + fd / 2 + 0.05)); // the code marker
  shellFront.add(box(3.6, 0.5, 0.2, mat(C["5a6988"]), 4.9, T - 1.1, fz + fd / 2 + 0.05)); // "TSA" badge strip
  const screwMat = mat(C["c0cbdc"], { roughness: 0.3, metalness: 0.5 });
  const screws: THREE.Mesh[] = [];
  for (const [sx, sy] of [[L + 0.7, T - 0.7], [R - 0.7, T - 0.7], [L + 0.7, B + 0.7], [R - 0.7, B + 0.7]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 8), screwMat);
    s.rotation.x = Math.PI / 2;
    s.position.set(sx, sy, fz + fd / 2 - 0.5);
    lock.add(s);
    screws.push(s);
  }

  // wheels on the axle: black rims with white digits; a brass sleeve with ONE notch on their right side
  const digitTex = tex(320, 40, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 320, 40);
    g.fillStyle = hex(24); for (let k = 0; k < 10; k++) g.fillRect(k * 32 + 30, 0, 2, 40);
    g.fillStyle = hex(19); g.font = '24px "Press Start 2P"'; g.textBaseline = "middle"; g.textAlign = "center";
    // the rim's v runs along the axle (screen x), u round it (screen y): draw each digit turned a quarter
    for (let k = 0; k < 10; k++) { g.save(); g.translate(k * 32 + 16, 20); g.rotate(DIGIT_TURN); g.fillText(String(k), 1, 1); g.restore(); }
  });
  const rimMat = new THREE.MeshStandardMaterial({ map: digitTex, roughness: 0.6 });
  const capMat = mat(C["262b44"]);
  const sleeveMat = mat(C["fee761"], { roughness: 0.4, metalness: 0.2, emissive: new THREE.Color(C["feae34"]), emissiveIntensity: 0.35 });
  const notchShape = () => { // a disc with one notch cut in at -y (turned to face up at the code)
    const s = new THREE.Shape();
    const half = 0.5;
    s.absarc(0, 0, SLEEVE_R, -Math.PI / 2 + half, Math.PI * 1.5 - half, false);
    s.lineTo(-0.3, -0.38);
    s.lineTo(0.3, -0.38);
    s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.28, 0, Math.PI * 2, true); s.holes.push(hole);
    return s;
  };
  const wheels: Wheel[] = [];
  for (let i = 0; i < 4; i++) {
    const group = new THREE.Group();
    lock.add(group);
    const spin = new THREE.Group();
    group.add(spin);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_L, 30, 1, false), [rimMat, capMat, capMat]);
    rim.rotation.z = Math.PI / 2;
    rim.castShadow = rim.receiveShadow = true;
    spin.add(rim);
    const sleeve = new THREE.Mesh(new THREE.ExtrudeGeometry(notchShape(), { depth: SLEEVE_L, bevelEnabled: false, curveSegments: 24 }), sleeveMat);
    sleeve.position.x = WHEEL_L / 2;
    sleeve.castShadow = true;
    spin.add(sleeve);
    wheels.push({ group, spin });
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 4 * PITCH_OPEN + 1, 8), mat(C["8b9bb4"], { metalness: 0.4, roughness: 0.3 }));
  axle.rotation.z = Math.PI / 2;
  axle.position.y = AX_Y;
  lock.add(axle);

  // the locking bar over the sleeves: four teeth reaching down onto them, two hooks reaching up into the pull slots
  const bar = new THREE.Group();
  lock.add(bar);
  const steel = mat(C["c0cbdc"], { roughness: 0.3, metalness: 0.45 });
  bar.add(box(4 * PITCH_OPEN + 3, 0.5, 0.9, steel, 1.2, 0, 0));
  const teeth: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], emissive: new THREE.Color(C["ff0044"]), emissiveIntensity: 0, roughness: 0.4 });
    const t = box(SLEEVE_L * 0.9, 0.9, 0.7, m);
    t.userData.i = i;
    bar.add(t);
    teeth.push(m);
  }
  for (const sx of SLOT_X) {
    const hook = box(0.5, 1.3, 0.7, steel, sx + 0.45, 0.85, 0);
    hook.add(box(0.5, 0.3, 0.7, steel, -0.4, 0.5, 0)); // the lip that catches the tab's hole
    bar.add(hook);
  }
  const button = box(2.2, 0.9, 1.8, mat(C["f77622"], { roughness: 0.4, emissive: new THREE.Color(C["be4a2f"]), emissiveIntensity: 0.3 }), 5.0, T + 0.35, 0.3);
  lock.add(button);
  const plunger = box(0.4, 2.2, 0.4, steel, 0, -1.1, -0.3); // links the button to the bar
  button.add(plunger);
  const barSpring = helix(0.35, 1.6, 4, 0.09, mat(C["8b9bb4"], { metalness: 0.5 }));
  lock.add(barSpring);

  // the two zip pulls: a slider on the seam with a flat tab whose tip plugs into a slot on the module's top edge
  const chrome = mat(C["ffffff"], { roughness: 0.25, metalness: 0.55 });
  const pulls: THREE.Group[] = [];
  const tabSprings: THREE.Mesh[] = [];
  SLOT_X.forEach((sx, k) => {
    const g = new THREE.Group();
    lock.add(g);
    const slider = box(1.5, 1.8, 1.0, mat(C["5a6988"], { metalness: 0.4, roughness: 0.35 }), sx * 0.4, T + 3.2 + k * 1.6, -0.6);
    g.add(slider);
    const tab = box(1.0, 2.8, 0.25, chrome, sx, T + 0.9, 0);
    g.add(tab);
    const hole = box(0.5, 0.4, 0.3, mat(C["181425"]), sx, T - 0.1, 0);
    g.add(hole);
    pulls.push(g);
    const sp = helix(0.25, 0.8, 3, 0.06, mat(C["8b9bb4"], { metalness: 0.5 }));
    sp.position.set(sx, T - 1.6, 0);
    lock.add(sp);
    tabSprings.push(sp);
  });

  return { renderer, scene, camera, lock, shellFront, shellBack, screws, wheels, bar, teeth, pulls, button, barSpring, tabSprings, suitcase, ledMat, beacon,
    lampMat, markerMat, signMat, lid, gaps, clothes };
}

export type Cam = { space: "world" | "lock"; pos: [number, number, number]; target: [number, number, number] };
export type Pose = {
  digits: number[]; // what each wheel shows (fractional while rolling)
  code: number[];
  explode: number; // 0 assembled, 1 the parts floating apart
  plate: number; // 0 the face plate on, 1 dropped away (exploded view)
  gone: number; // 0..1 the face plate leaving the frame (the cutaway)
  cut: number; // 1 the mechanism view: bigger recess, bar and springs shown
  spread: number; // 0 wheels at PITCH, 1 at PITCH_OPEN
  screws: number[]; // 0 in, 1 spun out
  press: number; // 0..1 the button pushed down (blocked: the bar stops on the sleeve rims)
  bounce: number; // the bar bouncing on its spring after a CLUNK
  tremble: number; // the thumb trembling on the button (x jitter)
  open: number; // 0..1 the pulls released and sprung out
  swing: number; // -1..1 the sprung pulls swinging
  zip: number; // 0..1 the pulls running round the seam
  lid: number; // 0..1 the lid swung open
  lidShake: number; // the case jolting on the slam
  clothes: number[]; // per item: 0 packed, 1..2 flying out, 2 landed, 3..4 flying back in
  teeth: ("r" | "g" | "n")[];
  red: number; // a blocked press: the red teeth flare
  lights: { beacon: number; led: number; marker: number; sign: number };
  cam: Cam | { from: Cam; to: Cam; t: number };
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const AX_Y = -0.7;
const camWorld = (S: LuggageScene, c: Cam, pos: THREE.Vector3, tgt: THREE.Vector3) => {
  pos.set(...c.pos); tgt.set(...c.target);
  if (c.space === "lock") { pos.applyMatrix4(S.lock.matrixWorld); tgt.applyMatrix4(S.lock.matrixWorld); }
};
// the clothes' landing spots (world): on the belt and the floor around the case
const LAND: [number, number, number][] = [
  [-16, 0, 9], [14, 0, 11], [-24, 0, 2], [22, 0, 5], [4, 0, 13], [26, 0, -4], [-10, -7, 22], [16, -7, 22],
  [-28, 0, -6], [2, -7, 26], [30, 0, 9], [-20, -7, 19],
];
// the zip path (suitcase space): pull 1 up the side and over the top to the hinge; pull 2 down the side and along the bottom
const SEAM_X = CASE.w / 2 + 0.05;
const MOD_T = LOCK_AT.y + BODY.h / 2, MOD_B = LOCK_AT.y - BODY.h / 2;

export function applyPose(S: LuggageScene, p: Pose) {
  const e = p.explode;
  const pitch = PITCH + (PITCH_OPEN - PITCH) * Math.max(p.spread, e);
  const x0 = -4.2 - (pitch - PITCH) * 1.2;
  S.wheels.forEach((w, i) => {
    w.group.position.set(x0 + i * pitch, AX_Y - e * 0.8, e * 1.2);
    w.spin.rotation.x = DIGIT0 + DIGIT_SIGN * (p.digits[i] * 2 * Math.PI) / 10;
    // the sleeve turns with the wheel, set so its notch faces UP exactly when the digit equals the code
    w.spin.children[1].rotation.set(Math.PI - DIGIT0 - DIGIT_SIGN * (p.code[i] * 2 * Math.PI) / 10, Math.PI / 2, 0);
  });
  const all = p.teeth.every((t) => t === "g");
  const drop = p.press * (all ? 0.55 : 0.12); // blocked: the teeth stop on the sleeve rims
  const barY = AX_Y + SLEEVE_R + 0.9 + 0.12 - drop + p.bounce + e * 3.2;
  S.bar.position.set(0, barY, e * 2.5);
  S.bar.children.forEach((c) => {
    if (c.userData.i !== undefined) c.position.set(x0 + c.userData.i * pitch + WHEEL_L / 2 + SLEEVE_L / 2, -0.65, 0);
  });
  S.teeth.forEach((m, i) => {
    const t = p.teeth[i];
    m.color.set(t === "g" ? C["63c74d"] : t === "r" ? C["ff0044"] : C["c0cbdc"]);
    m.emissive.set(t === "g" ? C["63c74d"] : C["ff0044"]);
    m.emissiveIntensity = t === "n" ? 0 : t === "r" ? 0.35 + 0.9 * p.red : 0.6;
  });
  S.button.position.set(5.0 + p.tremble, BODY.h / 2 + 0.35 - drop + e * 6, 0.3);
  S.barSpring.position.set(5.0, -BODY.h / 2 + 0.3 - e * 1.5, e * 2);
  S.barSpring.scale.y = 1 - drop * 0.6 + p.bounce;

  // the pulls: sprung out of their slots, swinging, then each runs its way round the seam
  S.pulls.forEach((g, k) => {
    let ox = e * (k ? 1.5 : -1.5), oy = p.open * 1.6 + e * 7, oz = e * 1.5;
    if (p.zip > 0) {
      if (k === 0) { // up 1.4 to the top edge, then over the top towards the hinge (lock -z)
        const L1 = 1.4, L2 = CASE.w, s = p.zip * (L1 + L2);
        oy += Math.min(s, L1); oz -= Math.max(0, s - L1);
      } else { // out in front of the module, down the side to the bottom, along the bottom
        const L1 = LOCK_AT.y + 6, L2 = CASE.w, s = p.zip * (L1 + L2);
        oy -= Math.min(s, L1); oz += 2.2 * Math.min(1, s / 2) - Math.max(0, s - L1);
      }
    }
    g.position.set(ox, oy, oz);
    g.rotation.z = p.open * (k ? -0.35 : 0.35) + p.swing * 0.5;
  });
  // the opened seam behind them
  const [up, top, down] = S.gaps;
  const s0 = p.zip * (1.4 + CASE.w), s1 = p.zip * (LOCK_AT.y + 6 + CASE.w);
  const upLen = Math.max(0.01, Math.min(s0, CASE.h - MOD_T)), topLen = Math.max(0.01, s0 - (CASE.h - MOD_T)), downLen = Math.max(0.01, Math.min(s1, MOD_B));
  up.visible = top.visible = down.visible = p.zip > 0 && p.lid < 0.05;
  up.scale.set(1, upLen, 1); up.position.set(SEAM_X, MOD_T + upLen / 2, 0);
  top.scale.set(topLen, 1, 1); top.position.set(CASE.w / 2 - topLen / 2, CASE.h + 0.05, 0);
  down.scale.set(1, downLen, 1); down.position.set(SEAM_X, MOD_B - downLen / 2, 0);

  S.tabSprings.forEach((sp) => { sp.visible = p.cut > 0 || e > 0; });
  // the face plate: drops away (exploded view), leaves the frame (cutaway), flies back on at the slam
  S.shellFront.visible = p.gone < 0.98;
  S.shellFront.position.set(0, -p.plate * 7.5 - p.gone * 40, p.plate * 5 + p.gone * 12);
  S.shellFront.rotation.set(p.plate * 0.7 + p.gone * 2, 0, p.plate * 0.12);
  S.screws.forEach((s, k) => {
    const o = p.screws[k];
    s.position.z = 0.3 + (BODY.d - 0.6) / 2 - 0.5 + o * (4 + k * 0.6) + p.gone * 12;
    s.position.y = (k < 2 ? 1 : -1) * (BODY.h / 2 - 0.7) + e * (k < 2 ? 1.5 : -1.5) - p.gone * 40;
    s.rotation.y = o * 12;
    s.visible = p.gone < 0.98;
  });
  S.shellBack.scale.set(1 + 0.45 * Math.max(p.spread, p.cut, e), 1 + 1.1 * Math.max(p.cut, e), 1);
  S.barSpring.visible = S.bar.visible = p.cut > 0 || e > 0;

  // the case: the lid swings about its hinge; a slam jolts the case
  S.lid.rotation.y = -p.lid * 1.95;
  S.suitcase.position.y = p.lidShake * 0.8;
  S.scene.updateMatrixWorld(true);
  // the clothes: packed in the back shell, thrown out in an arc, landed, thrown back
  S.clothes.forEach((m, i) => {
    const v = p.clothes[i];
    m.visible = v > 0 && v < 4;
    if (!m.visible) return;
    _c.set(((i % 3) - 1) * 7, 6 + Math.floor(i / 3) * 6, -6).applyMatrix4(S.suitcase.matrixWorld); // packed
    _d.set(...LAND[i]); _d.y += 0.8;
    const t = v < 2 ? v - 1 : v < 3 ? 1 : 1 - (v - 3);
    const ease = v < 2 ? t : t;
    m.position.lerpVectors(_c, _d, ease);
    m.position.y += Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * (18 + (i % 4) * 4) * (v === 2 ? 0 : 1);
    const spin = v === 2 ? 0 : (1 - Math.abs(t - 0.5) * 2) * 3 + i;
    m.rotation.set(v === 2 ? 0 : spin * 0.9, i * 0.7, v === 2 ? 0 : spin * 0.5);
  });

  // lights on the beat: the beacon (kick), the LED strip (bass), the code marker (hats), the sign (mids)
  S.beacon.intensity = 25 + 160 * p.lights.beacon;
  S.lampMat.emissiveIntensity = 0.45 + 1.6 * p.lights.beacon;
  S.ledMat.emissiveIntensity = 0.5 + 1.6 * p.lights.led;
  S.markerMat.emissiveIntensity = 0.3 + 1.8 * p.lights.marker;
  S.signMat.emissiveIntensity = 0.65 + 0.8 * p.lights.sign;

  if ("from" in p.cam) {
    camWorld(S, p.cam.from, _a, _b);
    camWorld(S, p.cam.to, _c, _d);
    _a.lerp(_c, p.cam.t); _b.lerp(_d, p.cam.t);
  } else camWorld(S, p.cam, _a, _b);
  S.camera.position.copy(_a);
  S.camera.lookAt(_b);
  S.camera.updateMatrixWorld();
}

/** World position of a lock-space point (for HUD labels). */
export function lockToWorld(S: LuggageScene, x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z).applyMatrix4(S.lock.matrixWorld);
}
