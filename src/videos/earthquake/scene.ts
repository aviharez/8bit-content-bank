import * as THREE from "three";
import { C } from "../../lib/palette";

// Two scenes in one frame. OUTSIDE: a night city seen from high up, the tall tower in the middle with its glass crown
// and the gold damper ball hanging in it. ROOM: the monitoring console we watch from, a steel wall with a window cut
// into it (the outside shows through), the chart recorder, the tilt dial, a desk. Both are set from the frame only.
export const W = 360, H = 640;
// the room camera looks straight at the wall (z = 0): 1 px = K world units there, so the 2D overlays line up
const ROOM_Z = 30, FOV = 40;
const K = (2 * ROOM_Z * Math.tan((FOV / 2) * (Math.PI / 180))) / H;
const px = (x: number) => (x - W / 2) * K;
const py = (y: number) => (H / 2 - y) * K;

export const WINDOW = { x0: 20, y0: 8, x1: 340, y1: 262 };
export const PAPER = { x0: 30, y0: 302, x1: 330, y1: 372 };
export const DIAL = { x: 78, y: 437, r: 30 };
export const SEG = { x0: 156, y0: 408, x1: 336, y1: 468 };
export const LAMPS = { x0: 236, y: 386, step: 13 };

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
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const glow = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });
function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
}
/** A box covering a pixel rectangle of the room's wall, front face at z = front. */
function panelBox(x0: number, y0: number, x1: number, y1: number, depth: number, m: THREE.Material | THREE.Material[], front = 0) {
  return box((x1 - x0) * K, (y1 - y0) * K, depth, m, px((x0 + x1) / 2), py((y0 + y1) / 2), front - depth / 2);
}

// ---------------------------------------------------------------- textures
const steelTex = (base: string, seam: string, light: string, w = 64, h = 64) => canvasTex(w, h, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = hash(i) < 0.5 ? seam : light; g.globalAlpha = 0.25; g.fillRect(Math.floor(hash(i + 3) * w), Math.floor(hash(i + 7) * h), 1 + Math.floor(hash(i + 9) * 6), 1); }
  g.globalAlpha = 1;
  g.fillStyle = seam; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
  g.fillStyle = light; g.fillRect(0, 1, w, 1); g.fillRect(1, 0, 1, h);
  for (const [x, y] of [[4, 4], [w - 5, 4], [4, h - 5], [w - 5, h - 5]]) { g.fillStyle = seam; g.fillRect(x, y, 2, 2); g.fillStyle = light; g.fillRect(x, y, 1, 1); }
});
const hazardTex = () => canvasTex(32, 8, (g) => {
  g.fillStyle = C["feae34"]; g.fillRect(0, 0, 32, 8);
  g.fillStyle = C["181425"];
  for (let x = -8; x < 32; x += 8) for (let y = 0; y < 8; y++) g.fillRect(x + y, y, 4, 1);
}, 8, 1);
const woodTex = () => canvasTex(64, 32, (g) => {
  g.fillStyle = C["733e39"]; g.fillRect(0, 0, 64, 32);
  for (let y = 0; y < 32; y += 2) { g.fillStyle = hash(y) < 0.5 ? C["3e2731"] : C["b86f50"]; g.globalAlpha = 0.35; g.fillRect(0, y, 64, 1); }
  g.globalAlpha = 1;
}, 4, 2);
/** Window grid for a building: lit/unlit cells; `lit` is the share of lit windows. */
const windowTex = (cols: number, rows: number, seed: number, lit: number, warm = true) => canvasTex(cols * 4, rows * 4, (g) => {
  g.fillStyle = C["262b44"]; g.fillRect(0, 0, cols * 4, rows * 4);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const r = hash(seed * 31 + i * 7 + j * 13);
    g.fillStyle = r < lit ? (warm ? (r < lit * 0.3 ? C["fee761"] : C["feae34"]) : C["2ce8f5"]) : C["181425"];
    g.fillRect(i * 4 + 1, j * 4 + 1, 2, 2);
  }
});
const dialTex = () => canvasTex(64, 64, (g) => {
  g.fillStyle = C["ead4aa"]; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill();
  // the scale: green in the middle, amber, red at the ends (from -60 to +60 degrees around the top)
  const arc = (a0: number, a1: number, c: string) => {
    g.strokeStyle = c; g.lineWidth = 5; g.beginPath();
    g.arc(32, 32, 24, -Math.PI / 2 + (a0 * Math.PI) / 180, -Math.PI / 2 + (a1 * Math.PI) / 180); g.stroke();
  };
  arc(-30, 30, C["63c74d"]); arc(30, 50, C["feae34"]); arc(-50, -30, C["feae34"]); arc(50, 70, C["e43b44"]); arc(-70, -50, C["e43b44"]);
  g.fillStyle = C["3e2731"];
  for (let a = -70; a <= 70; a += 10) {
    const t = -Math.PI / 2 + (a * Math.PI) / 180;
    g.fillRect(Math.round(32 + Math.cos(t) * 18), Math.round(32 + Math.sin(t) * 18), 1, 1);
  }
});
const skyTex = () => canvasTex(8, 64, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "#181425"); grad.addColorStop(0.6, "#262b44"); grad.addColorStop(1, "#3a4466");
  g.fillStyle = grad; g.fillRect(0, 0, 8, 64);
});

export type Pose = {
  lean: number; ball: number; ballFree: number; hat: number; kick: number; rumble: number; power: number; lit: number[][];
  frame: number; ch: number; zoom: number; topFall: number; floorsLeft: number; dust: number;
  debris: number[][]; // [x, y, z, spin] per piece
};

export type QuakeScene = {
  renderer: THREE.WebGLRenderer;
  outside: THREE.Scene; outCam: THREE.PerspectiveCamera; room: THREE.Scene; roomCam: THREE.PerspectiveCamera;
  tower: THREE.Group; upper: THREE.Group; lowerFloors: THREE.Mesh[]; ballPivot: THREE.Group; cables: THREE.Group; ball: THREE.Mesh;
  warning: THREE.MeshStandardMaterial; warnLight: THREE.PointLight; debris: THREE.Mesh[]; dust: THREE.Mesh[];
  cityWin: THREE.MeshStandardMaterial[]; glints: THREE.Mesh[]; streets: THREE.MeshStandardMaterial;
  needle: THREE.Group; lamps: THREE.MeshStandardMaterial[]; mug: THREE.Group; pencil: THREE.Mesh; coffee: THREE.Mesh;
};

function buildOutside() {
  const scene = new THREE.Scene();
  scene.background = skyTex();
  scene.fog = new THREE.Fog(C["262b44"], 160, 420);
  scene.add(new THREE.HemisphereLight(C["5a6988"], C["181425"], 0.9));
  const moon = new THREE.DirectionalLight(C["c0cbdc"], 0.8);
  moon.position.set(-80, 120, 60);
  scene.add(moon);
  // the moon and the stars
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(7, 16), new THREE.MeshBasicMaterial({ color: C["ead4aa"], fog: false }));
  moonDisc.position.set(-70, 108, -300);
  scene.add(moonDisc);
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ color: hash(i) < 0.3 ? C["fee761"] : C["c0cbdc"], fog: false }));
    s.position.set(-150 + 300 * hash(i + 1), 70 + 70 * hash(i + 2), -320);
    scene.add(s);
  }
  // hills far away
  for (let i = 0; i < 7; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(40 + 20 * hash(i + 5), 30 + 25 * hash(i + 6), 5), mat(C["193c3e"]));
    hill.position.set(-180 + i * 60, 0, -280);
    scene.add(hill);
  }
  // the ground, streets with lamps
  scene.add(box(600, 1, 500, mat(C["181425"]), 0, -0.5, -100));
  const streets = glow(C["feae34"], 1.2);
  for (let z = 40; z > -240; z -= 22) scene.add(box(400, 0.2, 1.4, mat(C["3a4466"]), 0, 0.1, z));
  for (let x = -200; x <= 200; x += 26) scene.add(box(1.4, 0.2, 400, mat(C["3a4466"]), x, 0.1, -100));
  for (let i = 0; i < 60; i++) scene.add(box(0.8, 0.8, 0.8, streets, -190 + 26 * (i % 16), 1.2, 40 - 22 * Math.floor(i / 16)));
  // the city: blocks around the tower, lower than it
  const cityWin: THREE.MeshStandardMaterial[] = [];
  const glints: THREE.Mesh[] = [];
  const blocks: [number, number, number, number, number][] = []; // x, z, w, d, h
  for (let i = 0; i < 70; i++) {
    const x = -170 + 340 * hash(i + 40), z = 80 - 280 * hash(i + 41);
    if (Math.abs(x) < 13 && Math.abs(z) < 13) continue;
    // keep the close-up's line of sight clear (camera front-right of the tower) and the landing strip to its right
    if (z > 0 && x > -44 && x < 84) continue;
    if (x > 8 && x < 64 && Math.abs(z) < 14) continue;
    const w = 9 + 12 * hash(i + 42), d = 9 + 9 * hash(i + 43);
    // tallest near the tower (a downtown), never as tall as its crown
    const h = 24 + 24 * hash(i + 44) * (1 - Math.min(0.6, Math.abs(x) / 260)) + (z < -60 ? 8 * hash(i + 45) : 0);
    blocks.push([x, z, w, d, h]);
  }
  blocks.forEach(([x, z, w, d, h], i) => {
    const winMat = new THREE.MeshStandardMaterial({
      map: windowTex(Math.round(w / 2), Math.round(h / 2), i + 1, 0.4), emissive: new THREE.Color(C["ffffff"]),
      emissiveMap: windowTex(Math.round(w / 2), Math.round(h / 2), i + 1, 0.4), emissiveIntensity: 1, roughness: 0.8,
    });
    cityWin.push(winMat);
    const top = mat(C["3a4466"]);
    scene.add(box(w, h, d, [winMat, winMat, top, top, winMat, winMat], x, h / 2, z));
  });
  // 64 glints: a window catches the shake (the rattles)
  const near = blocks.filter(([x, z, , , h]) => z > -80 && Math.abs(x) < 70 && h > 26);
  for (let i = 0; i < 64; i++) {
    const [x, z, w, d, h] = near[i % near.length];
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ color: C["ffffff"] }));
    g.position.set(x - w / 2 + 1.5 + (w - 3) * hash(i + 90), 3 + (h - 6) * hash(i + 91), z + d / 2 + 0.05);
    g.visible = false;
    scene.add(g);
    glints.push(g);
  }
  // the tower: 56 floors, the lower 28 stand on the ground, the upper 28 + the crown sit on a hinge at the break (its
  // right edge at floor 28) so the top half can tip over; the gold ball hangs in the glass crown
  const tower = new THREE.Group();
  const FLOOR_H = 52 / 56;
  const winM = new THREE.MeshStandardMaterial({
    map: windowTex(5, 1, 77, 0.6, false), emissive: new THREE.Color(C["ffffff"]), emissiveMap: windowTex(5, 1, 77, 0.6, false),
    emissiveIntensity: 0.9, roughness: 0.6,
  });
  const winM2 = new THREE.MeshStandardMaterial({
    map: windowTex(5, 1, 78, 0.45, false), emissive: new THREE.Color(C["ffffff"]), emissiveMap: windowTex(5, 1, 78, 0.45, false),
    emissiveIntensity: 0.9, roughness: 0.6,
  });
  const slabTop = mat(C["5a6988"]);
  const slab = (i: number) => {
    const m = i % 3 ? winM : winM2;
    const sl = box(11, FLOOR_H * 0.96, 11, [m, m, slabTop, slabTop, m, m], 0, i * FLOOR_H + FLOOR_H / 2, 0);
    return sl;
  };
  const lowerFloors: THREE.Mesh[] = [];
  for (let i = 0; i < 28; i++) { const sl = slab(i); lowerFloors.push(sl); tower.add(sl); }
  const upper = new THREE.Group();
  upper.position.set(5.5, 26, 0);
  tower.add(upper);
  const top = new THREE.Group();
  top.position.set(-5.5, -26, 0);
  upper.add(top);
  for (let i = 28; i < 56; i++) top.add(slab(i));
  top.add(box(12.5, 2, 12.5, mat(C["8b9bb4"]), 0, 53, 0));
  // crown: four corner posts, a floor and a roof; lit from inside so the ball reads
  const post = mat(C["c0cbdc"], { metalness: 0.3 });
  for (const [x, z] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) top.add(box(0.9, 13, 0.9, post, x, 60.5, z));
  top.add(box(12.5, 1.2, 12.5, mat(C["8b9bb4"]), 0, 67.6, 0));
  top.add(box(10, 0.4, 10, glow(C["0099db"], 0.25), 0, 54.2, 0));
  const inner = new THREE.PointLight(C["fee761"], 260, 22, 2);
  inner.position.set(0, 62, 5);
  top.add(inner);
  // the ball on four cables from the roof
  const ballPivot = new THREE.Group();
  ballPivot.position.set(0, 67, 0);
  const cables = new THREE.Group();
  for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cables.add(box(0.25, 7, 0.25, mat(C["8b9bb4"]), x, -3.5, z));
  ballPivot.add(cables);
  top.add(ballPivot);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(3.6, 14, 10), mat(C["feae34"], { metalness: 0.6, roughness: 0.35, emissive: new THREE.Color(C["b86f50"]), emissiveIntensity: 0.3 }));
  top.add(ball);
  // mast and the red warning lamp
  top.add(box(0.6, 7, 0.6, mat(C["8b9bb4"]), 0, 71.7, 0));
  const warning = glow(C["ff0044"], 0.3);
  top.add(box(1.6, 1.6, 1.6, warning, 0, 75.6, 0));
  const warnLight = new THREE.PointLight(C["ff0044"], 0, 30, 2);
  warnLight.position.set(0, 75.6, 2);
  top.add(warnLight);
  scene.add(tower);
  // debris (a pool; the frame decides where each piece is) and the dust cloud
  const debrisM = [mat(C["8b9bb4"]), mat(C["5a6988"]), glow(C["2ce8f5"], 0.6)];
  const debris: THREE.Mesh[] = [];
  for (let i = 0; i < 80; i++) { const d = box(1.2, 1.2, 1.2, debrisM[i % 3]); d.visible = false; scene.add(d); debris.push(d); }
  const dustM = [mat(C["c0cbdc"], { emissive: new THREE.Color(C["8b9bb4"]), emissiveIntensity: 0.6, flatShading: true }), mat(C["ead4aa"], { emissive: new THREE.Color(C["c0cbdc"]), emissiveIntensity: 0.4, flatShading: true })];
  const dust: THREE.Mesh[] = [];
  for (let i = 0; i < 70; i++) {
    const d = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), dustM[i % 2]);
    d.visible = false;
    scene.add(d);
    dust.push(d);
  }
  const outCam = new THREE.PerspectiveCamera(36, W / H, 1, 900);
  // far enough back to see the top two thirds of the tower over the city, the crown high in the window
  outCam.position.set(0, 40, 200);
  outCam.lookAt(0, 17, 0);
  return { outside: scene, outCam, tower, upper, lowerFloors, ballPivot, cables, ball, warning, warnLight, cityWin, glints, streets, debris, dust };
}

function buildRoom() {
  const scene = new THREE.Scene();
  scene.background = null;
  scene.add(new THREE.HemisphereLight(C["8b9bb4"], C["262b44"], 0.75));
  const lamp = new THREE.PointLight(C["fee761"], 260, 40, 1.6);
  lamp.position.set(0, py(520), 10);
  scene.add(lamp);
  const key = new THREE.DirectionalLight(C["c0cbdc"], 1.1);
  key.position.set(-10, 14, 30);
  scene.add(key);

  const steel = mat(C["ffffff"], { map: steelTex(C["3a4466"], C["181425"], C["5a6988"]), metalness: 0.2 });
  const steelDark = mat(C["ffffff"], { map: steelTex(C["262b44"], C["181425"], C["3a4466"]), metalness: 0.2 });
  const { x0, y0, x1, y1 } = WINDOW;
  // the wall around the window
  scene.add(panelBox(0, -40, W, y0, 1, steel, -0.2));
  scene.add(panelBox(-40, y0, x0, y1, 1, steel, -0.2));
  scene.add(panelBox(x1, y0, W + 40, y1, 1, steel, -0.2));
  scene.add(panelBox(-40, y1, W + 40, 700, 1, steelDark, -0.2));
  // the window's frame: a thick bezel with bolts
  const frameM = mat(C["5a6988"], { metalness: 0.4, roughness: 0.5 });
  const bolt = mat(C["c0cbdc"], { metalness: 0.6 });
  scene.add(panelBox(x0 - 6, y0 - 4, x1 + 6, y0 + 2, 0.6, frameM, 0.4));
  scene.add(panelBox(x0 - 6, y1 - 2, x1 + 6, y1 + 6, 0.6, frameM, 0.4));
  scene.add(panelBox(x0 - 6, y0 - 4, x0 + 2, y1 + 6, 0.6, frameM, 0.4));
  scene.add(panelBox(x1 - 2, y0 - 4, x1 + 6, y1 + 6, 0.6, frameM, 0.4));
  for (let i = 0; i <= 10; i++) {
    const x = x0 + ((x1 - x0) * i) / 10;
    scene.add(panelBox(x - 1, y1 + 1, x + 1, y1 + 3, 0.3, bolt, 0.6));
  }
  for (let j = 0; j <= 6; j++) {
    const y = y0 + ((y1 - y0) * j) / 6;
    scene.add(panelBox(x0 - 3, y - 1, x0 - 1, y + 1, 0.3, bolt, 0.6));
    scene.add(panelBox(x1 + 1, y - 1, x1 + 3, y + 1, 0.3, bolt, 0.6));
  }
  // hazard band under the window
  scene.add(panelBox(0, 268, W, 278, 0.4, mat(C["ffffff"], { map: hazardTex() }), 0.2));
  // the chart recorder: a housing, the paper slot (the paper is drawn in 2D over it), a pen rail, the chapter lamps
  const housing = mat(C["ffffff"], { map: steelTex(C["5a6988"], C["262b44"], C["8b9bb4"]), metalness: 0.3 });
  scene.add(panelBox(14, 282, 346, 400, 0.8, housing, 0.6));
  scene.add(panelBox(PAPER.x0 - 3, PAPER.y0 - 3, PAPER.x1 + 3, PAPER.y1 + 3, 0.2, mat(C["181425"]), 0.65));
  scene.add(panelBox(PAPER.x1 - 34, PAPER.y0 - 6, PAPER.x1 + 10, PAPER.y1 + 6, 0.3, mat(C["262b44"], { metalness: 0.4 }), 0.9));
  for (const [x, y] of [[18, 286], [340, 286], [18, 394], [340, 394]]) scene.add(panelBox(x - 1, y - 1, x + 1, y + 1, 0.2, bolt, 0.75));
  const lamps: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const m = glow(C["3a4466"], 0.2);
    lamps.push(m);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(5 * K, 5 * K, 0.3, 10), m);
    l.rotation.x = Math.PI / 2;
    l.position.set(px(LAMPS.x0 + i * LAMPS.step), py(LAMPS.y), 0.75);
    scene.add(l);
  }
  // the tilt dial: a bezel, the face, a needle on a pivot
  const dial = new THREE.Group();
  dial.position.set(px(DIAL.x), py(DIAL.y), 0);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry((DIAL.r + 5) * K, (DIAL.r + 6) * K, 0.6, 24), mat(C["8b9bb4"], { metalness: 0.5, roughness: 0.4 }));
  bezel.rotation.x = Math.PI / 2;
  bezel.position.z = 0.1;
  dial.add(bezel);
  const face = new THREE.Mesh(new THREE.CircleGeometry(DIAL.r * K, 24), mat(C["ffffff"], { map: dialTex() }));
  face.position.z = 0.42;
  dial.add(face);
  const needle = new THREE.Group();
  needle.position.z = 0.5;
  needle.add(box(1.6 * K, 24 * K, 0.05, mat(C["e43b44"], { emissive: new THREE.Color(C["a22633"]), emissiveIntensity: 0.4 }), 0, 11 * K, 0));
  needle.add(new THREE.Mesh(new THREE.CircleGeometry(3 * K, 10), mat(C["181425"])));
  dial.add(needle);
  scene.add(dial);
  scene.add(panelBox(DIAL.x - 50, DIAL.y - 36, DIAL.x + 72, DIAL.y + 38, 0.5, housing, 0.3));
  // the magnitude readout's bezel (digits drawn in 2D)
  scene.add(panelBox(SEG.x0 - 4, SEG.y0 - 4, SEG.x1 + 4, SEG.y1 + 4, 0.5, housing, 0.3));
  scene.add(panelBox(SEG.x0 + 4, SEG.y0 + 18, SEG.x1 - 4, SEG.y1 - 4, 0.2, mat(C["181425"]), 0.4));
  // the desk: a wood top coming toward us, a hazard edge, a mug, a clipboard, a pencil
  const deskY = py(476);
  scene.add(box(16, 0.8, 14, mat(C["ffffff"], { map: woodTex() }), 0, deskY - 0.4, 7));
  scene.add(box(16, 0.5, 0.3, mat(C["ffffff"], { map: hazardTex() }), 0, deskY - 0.2, 14.1));
  const mug = new THREE.Group();
  mug.position.set(3.2, deskY, 7.5);
  mug.scale.setScalar(0.8);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 1.9, 14), mat(C["e43b44"]));
  cup.position.y = 0.95;
  mug.add(cup);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 6, 10), mat(C["e43b44"]));
  handle.position.set(0.95, 1.0, 0);
  mug.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.72, 14), mat(C["3e2731"], { roughness: 0.2 }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 1.75;
  mug.add(coffee);
  scene.add(mug);
  const board = box(3.6, 0.12, 4.6, mat(C["b86f50"]), -2.4, deskY + 0.06, 6.2);
  board.rotation.y = -0.25;
  scene.add(board);
  const sheet = box(3.1, 0.13, 3.9, mat(C["ead4aa"]), -2.4, deskY + 0.08, 6.35);
  sheet.rotation.y = -0.25;
  scene.add(sheet);
  for (let i = 0; i < 7; i++) {
    const line = box(2.2 - (i % 3) * 0.4, 0.14, 0.08, mat(C["8b9bb4"]), -2.55 + 0.03 * i, deskY + 0.09, 4.9 + i * 0.45);
    line.rotation.y = -0.25;
    scene.add(line);
  }
  scene.add(box(1.5, 0.16, 0.5, mat(C["c0cbdc"], { metalness: 0.6 }), -2.9, deskY + 0.14, 4.0));
  const pencil = box(3.2, 0.22, 0.22, mat(C["feae34"]), 0.2, deskY + 0.11, 9.6);
  pencil.rotation.y = 0.4;
  scene.add(pencil);
  const roomCam = new THREE.PerspectiveCamera(FOV, W / H, 0.5, 200);
  roomCam.position.set(0, 0, ROOM_Z);
  roomCam.lookAt(0, 0, 0);
  return { room: scene, roomCam, needle, lamps, mug, pencil, coffee };
}

export function buildScene(): QuakeScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true, alpha: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.autoClear = false;
  return { renderer, ...buildOutside(), ...buildRoom() };
}

export function applyPose(S: QuakeScene, p: Pose) {
  // the tower leans from its base (4 degrees at full swing); the ball swings against it in the crown
  S.tower.rotation.z = -p.lean * (4 * Math.PI) / 180;
  // the top half tips over to the right from the break, accelerating (gone in the dust after the crash)
  S.upper.rotation.z = -p.topFall * (Math.PI / 2) * 0.95;
  S.upper.visible = p.topFall < 1;
  S.lowerFloors.forEach((f, i) => (f.visible = i < p.floorsLeft));
  // the ball hangs from its pivot until the cables snap, then flies out on its swing and drops
  const r = (p.ball - p.lean) * 0.3;
  S.ballPivot.rotation.z = r;
  S.cables.visible = p.ballFree === 0;
  if (p.ballFree === 0) S.ball.position.set(Math.sin(r) * 9.5, 67 - Math.cos(r) * 9.5, 0);
  else {
    const t = p.ballFree;
    S.ball.position.set(Math.sin(r) * 9.5 - 9 * t, Math.max(3.6, 67 - Math.cos(r) * 9.5 - 14 * t * t), 2 * t);
  }
  S.ball.visible = p.ballFree < 2.4;
  S.debris.forEach((d, i) => {
    const q = p.debris[i];
    d.visible = !!q;
    if (q) { d.position.set(q[0], q[1], q[2]); d.rotation.set(q[3], q[3] * 1.3, 0); }
  });
  // dust: boxes round the base and along where the top half landed, growing with the collapse
  S.dust.forEach((d, i) => {
    const h1 = hash(i + 500), h2 = hash(i + 501), h3 = hash(i + 502);
    const along = i < 26; // the landing line of the top half (to the right)
    const grow = Math.max(0, Math.min(1, p.dust * 1.5 - h3 * 0.5));
    d.visible = grow > 0;
    const sz = (2 + 5 * h1) * (0.4 + 0.9 * grow) * (along ? 1 : 0.6); // small round the stump, so its floors read
    d.scale.set(sz, sz * 0.8, sz);
    d.rotation.set(h1 * 6, h2 * 6, h3 * 6);
    // puffs billow out and up from the base / the landing line
    const rise = (along ? 6 : 18) * grow * h3;
    d.position.set(along ? 10 + 46 * h2 : -14 + 28 * h2 + 8 * (h2 - 0.5) * grow, sz * 0.5 + rise, along ? -12 + 24 * h1 + 6 * grow : -16 + 10 * h1);
  });
  S.warning.emissiveIntensity = 0.3 + 2.4 * p.hat;
  S.warnLight.intensity = 60 * p.hat;
  S.cityWin.forEach((m, i) => { m.emissiveIntensity = p.power >= 1 ? 1 : hash(i + 300) < p.power ? 1 : 0.06; });
  S.streets.emissiveIntensity = 1.2 * p.power;
  S.glints.forEach((g) => (g.visible = false));
  for (const [win] of p.lit) S.glints[win].visible = true;
  // the needle: tilt to +-60 degrees at full swing
  S.needle.rotation.z = -p.lean * (Math.PI / 3);
  S.lamps.forEach((m, i) => {
    m.color.set(i === p.ch ? C["ff0044"] : i < p.ch ? C["feae34"] : C["3a4466"]);
    m.emissive.set(i === p.ch ? C["ff0044"] : i < p.ch ? C["feae34"] : C["262b44"]);
    m.emissiveIntensity = i === p.ch ? 1.6 : i < p.ch ? 0.5 : 0.1;
  });
  // the desk rattles on the rumble: the mug and the pencil hop, the coffee tilts
  S.mug.position.y = py(476) + 0.08 * p.rumble;
  S.coffee.rotation.z = 0.12 * p.rumble * (p.frame % 2 ? 1 : -1);
  S.pencil.position.y = py(476) + 0.11 + 0.1 * p.rumble;
}

/** The room camera flies through the window over the first half of the zoom; the window then fills the frame. */
export function roomView(zoom: number) {
  const u = Math.min(1, zoom / 0.5);
  const e = u * u * (3 - 2 * u);
  const camY = py((WINDOW.y0 + WINDOW.y1) / 2) * e;
  const z = ROOM_Z + (10.5 - ROOM_Z) * e;
  const m = ROOM_Z / z;
  // 2D drawn at the room's base frame maps to: x' = a + m x, y' = b + m y
  return { visible: u < 1, camY, z, m, a: W / 2 - (W / 2) * m, b: H / 2 - (H / 2) * m + (camY * m) / K };
}

const FAR = { pos: new THREE.Vector3(0, 40, 200), at: new THREE.Vector3(0, 17, 0), fov: 36 };
const CLOSE = { pos: new THREE.Vector3(30, 50, 82), at: new THREE.Vector3(0, 55, 0), fov: 40 };
// the collapse: pull back and to the right to see the top half land and the floors go
const WIDE = { pos: new THREE.Vector3(40, 46, 150), at: new THREE.Vector3(14, 24, 0), fov: 42 };

export function render(S: QuakeScene, zoom: number, pull = 0, sx = 0, sy = 0) {
  const v = roomView(zoom);
  // the outside, scaled so the part seen through the window stays where the window is, then dollied in close
  const u2 = Math.max(0, Math.min(1, (zoom - 0.5) / 0.5));
  const e2 = u2 * u2 * (3 - 2 * u2);
  S.outCam.position.lerpVectors(FAR.pos, CLOSE.pos, e2);
  S.outCam.lookAt(new THREE.Vector3().lerpVectors(FAR.at, CLOSE.at, e2));
  S.outCam.fov = FAR.fov + (CLOSE.fov - FAR.fov) * e2;
  if (pull > 0) {
    const at = new THREE.Vector3().lerpVectors(CLOSE.at, WIDE.at, pull);
    S.outCam.position.lerpVectors(CLOSE.pos, WIDE.pos, pull);
    S.outCam.lookAt(at);
    S.outCam.fov = CLOSE.fov + (WIDE.fov - CLOSE.fov) * pull;
  }
  S.outCam.updateProjectionMatrix();
  const sEnd = ROOM_Z / 10.5;
  const s = v.visible ? v.m : sEnd + (1 - sEnd) * e2;
  // far-frame point (x, y) shows at screen (a + m x, b + m y) while flying; afterwards blend to the plain view
  const ox = v.visible ? -v.a : (W / 2) * s - W / 2;
  const centreY = v.visible ? 0 : ((WINDOW.y0 + WINDOW.y1) / 2) * (1 - e2) + (H / 2) * e2;
  const oy = v.visible ? -v.b : centreY * s - H / 2;
  // the shake moves the outside world only (the console stays still)
  S.outCam.setViewOffset(W * s, H * s, ox - sx, oy - sy, W, H);
  S.renderer.setClearColor(C["181425"], 1);
  S.renderer.clear();
  S.renderer.render(S.outside, S.outCam);
  if (!v.visible) return v;
  S.roomCam.position.set(0, v.camY, v.z);
  S.roomCam.lookAt(0, v.camY, 0);
  S.renderer.clearDepth();
  S.renderer.render(S.room, S.roomCam);
  return v;
}
