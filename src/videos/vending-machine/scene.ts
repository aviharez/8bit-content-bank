import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";

// World units: x right, y up, z toward the camera. A red snack vending machine stands on a subway platform (floor at
// y = 0), its glass front at z = 9. Left of the front: the glass window with 4 rows (A-D) x 4 spirals; right: the
// control panel (credit display, keypad, coin slot, return button, return cup). Behind the panel's front plate sits the
// coin checker; the cutaway hides the plate. Bottom: the pick-up bin with its flap.
import {
  B4, BODY, CUP, COL_X, DEEP_Z, FRONT, MECH, MECH_Z, PCX, PW, PWIN, PX0, PX1, ROW_Y, SHELF_FRONT, SLOT, SPIRAL_PITCH, SPIRAL_R,
  SPIRAL_TURNS, SPIRAL_Z0, WIN, railPoint,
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
function textPanel(w: number, h: number, px: number, lines: { t: string; c: number; size: number }[], bg = 25, glow = 1.0) {
  const t = tex(px, Math.round((px * h) / w), (g) => {
    const H = Math.round((px * h) / w);
    g.fillStyle = hex(bg); g.fillRect(0, 0, px, H);
    g.textBaseline = "middle"; g.textAlign = "center";
    lines.forEach((l, i) => {
      g.font = `${l.size}px "Press Start 2P"`;
      g.fillStyle = hex(l.c);
      g.fillText(l.t, px / 2, ((i + 0.5) * H) / lines.length + 1);
    });
  });
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: glow });
}

function helix(r: number, len: number, turns: number, wire: number, m: THREE.Material) {
  const pts: THREE.Vector3[] = [];
  const n = turns * 16;
  for (let k = 0; k <= n; k++) {
    const a = (k / 16) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, (k / n) * len));
  }
  return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, wire, 5, false), m);
}

export type Bag = THREE.Group;
export type Kind = "coin" | "washer" | "small" | "token" | "slug";
export type VendScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  b4Spiral: THREE.Group; b4Bags: Bag[]; pieces: Record<Kind, THREE.Group>;
  magnetGlow: THREE.MeshStandardMaterial; testLamps: THREE.MeshStandardMaterial[]; cradle: THREE.Group; flap: THREE.Mesh;
  winGlass: THREE.MeshStandardMaterial; header: THREE.MeshStandardMaterial; frontLight: THREE.PointLight;
  leds: THREE.MeshStandardMaterial; arrows: THREE.MeshStandardMaterial; cashGlow: THREE.MeshStandardMaterial;
  parts: THREE.MeshStandardMaterial[][]; keys: { B: THREE.MeshStandardMaterial; 4: THREE.MeshStandardMaterial };
  display: { tex: THREE.CanvasTexture; g: CanvasRenderingContext2D; text: string };
};

// a chip bag: a puffy box with a darker crimp at top and bottom and a lighter band (label) in the middle
const BAG_COLORS = [[8, 7, 11], [10, 9, 0], [17, 16, 19], [12, 13, 11]];
function bag(col: number): Bag {
  const [body, crimp, band] = BAG_COLORS[col];
  const g = new THREE.Group();
  g.add(box(3.0, 3.6, 1.1, mat(hex(body), { roughness: 0.35 }), 0, 0, 0));
  g.add(box(3.1, 0.5, 0.5, mat(hex(crimp)), 0, 2.0, 0));
  g.add(box(3.1, 0.5, 0.5, mat(hex(crimp)), 0, -2.0, 0));
  g.add(box(2.2, 1.0, 1.15, mat(hex(band), { roughness: 0.3 }), 0, 0.2, 0));
  return g;
}

function coinMesh(color: string, r = 0.85) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.28, 18), mat(color, { metalness: 0.5, roughness: 0.35 }));
  c.rotation.x = Math.PI / 2;
  g.add(c);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.06, 4, 18), mat(C["fee761"], { metalness: 0.5 }));
  rim.position.z = 0.15;
  g.add(rim);
  return g;
}

export function buildScene(width: number, height: number): VendScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 700);

  scene.add(new THREE.HemisphereLight(C["8b9bb4"], C["262b44"], 0.9));
  const key = new THREE.DirectionalLight(C["ffffff"], 1.2);
  key.position.set(40, 90, 50);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 80, bottom: -20, near: 1, far: 260 });
  scene.add(key);

  // ---------------------------------------------------------------- platform: floor, tiled wall, sign, lamps, bench
  const floorTex = tex(32, 32, (g) => {
    g.fillStyle = hex(22); g.fillRect(0, 0, 32, 32);
    g.fillStyle = hex(23); g.fillRect(0, 0, 32, 1); g.fillRect(0, 0, 1, 32);
  }, 24, 24);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  // the yellow safety line along the platform edge, in front of the machine
  const line = new THREE.Mesh(new THREE.PlaneGeometry(480, 3), glowMat(C["feae34"], 0.5));
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.05, 46);
  scene.add(line);
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(480, 200), mat(C["181425"]));
  pit.rotation.x = -Math.PI / 2;
  pit.position.set(0, 0.06, 150);
  scene.add(pit);
  // subway tiles on the back wall: white-ish tiles, a teal band at eye height
  const wallTex = tex(32, 64, (g) => {
    g.fillStyle = hex(20); g.fillRect(0, 0, 32, 64);
    g.fillStyle = hex(21);
    for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 32, 1);
    for (let y = 0; y < 64; y += 8) g.fillRect((y / 8) % 2 ? 0 : 16, y, 1, 8);
    g.fillStyle = hex(15); g.fillRect(0, 40, 32, 8);
  }, 16, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(480, 120), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.4 }));
  wall.position.set(0, 60, -14);
  wall.receiveShadow = true;
  scene.add(wall);
  // station sign over the machine's left
  const sign = box(46, 9, 2, [mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]),
    textPanel(46, 9, 184, [{ t: "SQUARE WAVE ST", c: 19, size: 16 }], 16, 1.1), mat(C["3a4466"])], -40, 62, -12);
  scene.add(sign);
  // a lit ad panel to the right of the machine
  const ad = box(22, 30, 1.5, [mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]),
    textPanel(22, 30, 88, [{ t: "", c: 19, size: 8 }, { t: "128", c: 11, size: 16 }, { t: "BPM", c: 18, size: 16 }, { t: "", c: 19, size: 8 }], 27, 1.0),
    mat(C["3a4466"])], 36, 28, -13);
  scene.add(ad);
  // ceiling light strips
  for (let k = -3; k <= 3; k++) scene.add(box(30, 1.2, 3, glowMat(C["ffffff"], 1.2), k * 44, 96, 10));
  // a bench to the left
  scene.add(box(30, 1.6, 7, mat(C["0099db"]), -38, 9, -6));
  scene.add(box(30, 6, 1.2, mat(C["0099db"]), -38, 14, -9.4));
  for (const x of [-50, -26]) scene.add(box(1.4, 8.5, 6, mat(C["3a4466"]), x, 4.2, -6));
  // a trash bin to the right
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(4, 3.6, 14, 12), mat(C["5a6988"]));
  tb.position.set(22, 7, -4);
  tb.castShadow = true;
  scene.add(tb);

  // ---------------------------------------------------------------- the machine
  const machine = new THREE.Group();
  scene.add(machine);
  const red = mat(C["a22633"], { roughness: 0.45 }), redLite = mat(C["e43b44"], { roughness: 0.45 }), dark = mat(C["262b44"]);
  const W = BODY.w, H = BODY.h, D = BODY.d, X0 = -W / 2, X1 = W / 2;
  // hollow body: back, sides, top (so the window and the cutaway look into it)
  const innerDark = mat(C["262b44"], { roughness: 0.9 });
  machine.add(box(W, H, 1, [red, red, red, red, innerDark, red], 0, H / 2, -D / 2 + 0.5));
  machine.add(box(1, H, D, [red, innerDark, red, red, red, red], X0 + 0.5, H / 2, 0));
  machine.add(box(1, H, D, [redLite, innerDark, redLite, redLite, redLite, redLite], X1 - 0.5, H / 2, 0));
  machine.add(box(W, 1, D, [red, red, redLite, innerDark, red, red], 0, H - 0.5, 0));
  // inside the window: dark walls left, right (the divider to the coin compartment) and ceiling
  machine.add(box(0.6, WIN.y1 - WIN.y0 + 2, D - 1, innerDark, WIN.x0 - 0.3, (WIN.y0 + WIN.y1) / 2, 0));
  machine.add(box(0.6, H - 4, D - 1, innerDark, WIN.x1 + 0.9, H / 2, 0));
  machine.add(box(WIN.x1 - WIN.x0, 0.6, D - 1, innerDark, (WIN.x0 + WIN.x1) / 2, WIN.y1 + 0.3, 0));
  machine.add(box(W + 1, 1.2, D + 1, dark, 0, 0.6, 0)); // plinth
  // header: the lit SNACKS sign across the top of the front
  const header = textPanel(W, 4.4, 208, [{ t: "SNACKS", c: 11, size: 16 }], 7, 1.2);
  machine.add(box(W, 4.4, 1, [dark, dark, dark, dark, header, dark], 0, H - 2.5, FRONT));
  // the frame around the window (front face), the window's dark interior and the glass
  const frame = mat(C["be4a2f"]);
  machine.add(box(1.2, WIN.y1 - WIN.y0 + 2.4, 1, frame, WIN.x0 - 0.6, (WIN.y0 + WIN.y1) / 2, FRONT));
  machine.add(box(1.2, WIN.y1 - WIN.y0 + 2.4, 1, frame, WIN.x1 + 0.6, (WIN.y0 + WIN.y1) / 2, FRONT));
  machine.add(box(WIN.x1 - WIN.x0 + 2.4, 1.2, 1, frame, (WIN.x0 + WIN.x1) / 2, WIN.y1 + 0.6, FRONT));
  machine.add(box(WIN.x1 - WIN.x0 + 2.4, 1.2, 1, frame, (WIN.x0 + WIN.x1) / 2, WIN.y0 - 0.6, FRONT));
  machine.add(box(X0 - WIN.x0 + 0 + 1, H - 6, 1, red, (X0 + WIN.x0) / 2 - 0.5, H / 2 - 2, FRONT)); // left strip
  // interior: back wall and two side walls, darker so the bags read
  const inner = mat(C["3a4466"], { roughness: 0.8 });
  machine.add(box(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, 0.5, inner, (WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, SPIRAL_Z0 - 1));
  // shelves, spirals, bags
  const wire = mat(C["c0cbdc"], { metalness: 0.6, roughness: 0.3 });
  const spirals: THREE.Group[][] = [], bags: Bag[][] = [];
  ROW_Y.forEach((y, r) => {
    machine.add(box(WIN.x1 - WIN.x0, 0.5, SHELF_FRONT - SPIRAL_Z0 + 1, mat(C["5a6988"]), (WIN.x0 + WIN.x1) / 2, y - 0.25, (SHELF_FRONT + SPIRAL_Z0 - 1) / 2));
    // the price strip on the shelf edge
    machine.add(box(WIN.x1 - WIN.x0, 0.9, 0.3, mat(C["181425"]), (WIN.x0 + WIN.x1) / 2, y - 0.5, SHELF_FRONT));
    spirals.push([]); bags.push([]);
    COL_X.forEach((x, c) => {
      const s = new THREE.Group();
      s.position.set(x, y + SPIRAL_R + 0.25, SPIRAL_Z0);
      s.add(helix(SPIRAL_R, SHELF_FRONT - SPIRAL_Z0, SPIRAL_TURNS, 0.16, wire));
      machine.add(s);
      spirals[r].push(s);
      if (r === B4.row && c === B4.col) return; // B4's bags are animated from the timeline
      for (let k = 0; k < SPIRAL_TURNS; k++) {
        const b = bag((c + r) % 4);
        b.position.set(x, y + 2.0, SPIRAL_Z0 + 1.3 + k * SPIRAL_PITCH);
        machine.add(b);
        bags[r].push(b);
      }
    });
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0),
    new THREE.MeshStandardMaterial({ color: C["2ce8f5"], transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2 }));
  glass.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, FRONT + 0.1);
  machine.add(glass);
  const inLight = new THREE.PointLight(C["ffffff"], 160, 40, 1.4);
  inLight.position.set(-4, 44, 4);
  machine.add(inLight);
  // B4: its spiral turns, and its 7 bags (5 + 2 refills) are placed from the timeline
  const b4Spiral = spirals[B4.row][B4.col];
  const b4Bags: Bag[] = [];
  for (let k = 0; k < 7; k++) { const b = bag((B4.col + B4.row) % 4); scene.add(b); b4Bags.push(b); }

  // ---------------------------------------------------------------- the pick-up bin: an opening with a hinged flap
  const BX0 = WIN.x0 + 0.6, BX1 = WIN.x1 - 0.6, BY0 = 5.6, BY1 = 11.2, BCX = (BX0 + BX1) / 2;
  machine.add(box(WIN.x1 - WIN.x0 + 1.2, BY0 - 2, 1, red, (WIN.x0 + WIN.x1) / 2 + 0.6, 2 + (BY0 - 2) / 2, FRONT - 0.2)); // below
  machine.add(box(WIN.x1 - WIN.x0 + 1.2, WIN.y0 - 0.6 - BY1, 1, red, (WIN.x0 + WIN.x1) / 2 + 0.6, (BY1 + WIN.y0 - 0.6) / 2, FRONT - 0.2)); // above
  machine.add(box(BX0 - WIN.x0 + 0.6, BY1 - BY0, 1, red, (WIN.x0 - 0.6 + BX0) / 2, (BY0 + BY1) / 2, FRONT - 0.2));
  machine.add(box(WIN.x1 + 1.2 - BX1, BY1 - BY0, 1, red, (BX1 + WIN.x1 + 1.2) / 2, (BY0 + BY1) / 2, FRONT - 0.2));
  const binDark = mat(C["181425"], { roughness: 0.9 });
  machine.add(box(BX1 - BX0, 0.4, 5, binDark, BCX, BY0 - 0.2, FRONT - 2.6)); // bin floor
  machine.add(box(BX1 - BX0, BY1 - BY0 + 1, 0.4, binDark, BCX, (BY0 + BY1) / 2, FRONT - 5)); // bin back
  machine.add(box(BX1 - BX0, 0.4, 3.6, binDark, BCX, 13.0, FRONT - 1.8)); // the chute roof between window and bin
  const flap = new THREE.Mesh(new THREE.BoxGeometry(BX1 - BX0, BY1 - BY0, 0.3),
    [mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), mat(C["3a4466"]), textPanel(BX1 - BX0, BY1 - BY0, 136, [{ t: "PUSH", c: 21, size: 16 }], 23, 0.5), mat(C["3a4466"])]);
  flap.geometry.translate(0, -(BY1 - BY0) / 2, 0); // hinge on its top edge
  flap.position.set(BCX, BY1, FRONT + 0.45);
  machine.add(flap);

  // ---------------------------------------------------------------- the control panel: a plate with a window onto the checker
  const plateM = mat(C["3a4466"], { roughness: 0.5 });
  const PY0 = 2.5, PY1 = 45.4;
  machine.add(box(PW, PWIN.y0 - PY0, 1, plateM, PCX, (PY0 + PWIN.y0) / 2, FRONT));
  machine.add(box(PW, PY1 - PWIN.y1, 1, plateM, PCX, (PWIN.y1 + PY1) / 2, FRONT));
  machine.add(box(PWIN.x0 - PX0, PWIN.y1 - PWIN.y0, 1, plateM, (PX0 + PWIN.x0) / 2, (PWIN.y0 + PWIN.y1) / 2, FRONT));
  machine.add(box(PX1 - PWIN.x1, PWIN.y1 - PWIN.y0, 1, plateM, (PWIN.x1 + PX1) / 2, (PWIN.y0 + PWIN.y1) / 2, FRONT));
  const winGlass = new THREE.MeshStandardMaterial({ color: C["2ce8f5"], transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.2, depthWrite: false });
  const wg = new THREE.Mesh(new THREE.PlaneGeometry(PWIN.x1 - PWIN.x0, PWIN.y1 - PWIN.y0), winGlass);
  wg.position.set((PWIN.x0 + PWIN.x1) / 2, (PWIN.y0 + PWIN.y1) / 2, FRONT + 0.52);
  machine.add(wg);
  // the display: a canvas texture redrawn when its text changes
  const dc = document.createElement("canvas");
  dc.width = 96; dc.height = 32;
  const dg = dc.getContext("2d")!;
  const dtex = new THREE.CanvasTexture(dc);
  dtex.magFilter = dtex.minFilter = THREE.NearestFilter;
  dtex.generateMipmaps = false;
  dtex.colorSpace = THREE.SRGBColorSpace;
  const dispM = new THREE.MeshStandardMaterial({ map: dtex, emissiveMap: dtex, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 1.3 });
  machine.add(box(PW - 1.4, 2.6, 0.5, [plateM, plateM, plateM, plateM, dispM, plateM], PCX, 43.4, FRONT + 0.6));
  // keypad 3 x 4 on the right; the coin slot on the left, with blinking arrows pointing at it
  const keys = { B: mat(C["c0cbdc"]), 4: mat(C["c0cbdc"]) };
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const m = r === 3 && c === 0 ? keys.B : r === 0 && c === 2 ? keys[4] : mat(r === 3 && c === 2 ? C["63c74d"] : C["c0cbdc"]);
    machine.add(box(0.9, 0.7, 0.5, m, 9.9 + c * 1.1, 41.0 - r * 1.0, FRONT + 0.6));
  }
  const chrome = mat(C["c0cbdc"], { metalness: 0.6, roughness: 0.3 });
  machine.add(box(2.0, 3.2, 0.5, chrome, SLOT[0], SLOT[1], FRONT + 0.6));
  machine.add(box(0.4, 2.2, 0.3, mat(C["181425"]), SLOT[0], SLOT[1], FRONT + 0.9));
  const arrows = glowMat(C["feae34"], 0.3);
  for (let k = 0; k < 2; k++) machine.add(box(0.7, 0.5, 0.3, arrows, SLOT[0], SLOT[1] - 2.3 - k * 0.8, FRONT + 0.7));
  machine.add(box(1.2, 1.2, 0.6, mat(C["e43b44"]), PX1 - 1.4, PWIN.y0 - 1.6, FRONT + 0.6)); // return button
  // return cup: a recess with a chrome lip
  machine.add(box(4.0, 3.0, 0.6, mat(C["181425"]), CUP[0], CUP[1] + 0.4, FRONT + 0.4));
  machine.add(box(4.2, 0.7, 1.6, chrome, CUP[0], CUP[1] - 1.1, FRONT + 0.8));
  // the LED strip on the machine's right front edge (the bass)
  const leds = glowMat(C["2ce8f5"], 0.2);
  for (let k = 0; k < 14; k++) machine.add(box(0.5, 1.6, 0.5, leds, BODY.w / 2 + 0.1, 5 + k * 3, FRONT + 0.2));

  // ---------------------------------------------------------------- the coin checker, seen through the window
  // top to bottom: slot -> rail 1 (SIZE gap) -> rail 2 (MAGNET) -> cradle (WEIGHT) -> CASH box, or the red slide to RETURN
  const mech = new THREE.Group();
  machine.add(mech);
  mech.add(box(PW - 0.4, PWIN.y1 - PWIN.y0 + 2, 0.4, mat(C["262b44"], { roughness: 0.9 }), PCX, (PWIN.y0 + PWIN.y1) / 2, DEEP_Z - 0.8));
  const part = (c: string) => mat(c, { metalness: 0.5, roughness: 0.35, emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 0 });
  const parts: THREE.MeshStandardMaterial[][] = [[], [], [], []];
  const steel = part(C["c0cbdc"]);
  parts[0].push(steel);
  const railMesh = (p: readonly number[], q: readonly number[], t: number, m: THREE.Material, z = MECH_Z, d = 1.2) => {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const r = box(len, t, d, m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z);
    r.rotation.z = Math.atan2(dy, dx);
    return r;
  };
  const testLamps: THREE.MeshStandardMaterial[] = [];
  const lamp = (x: number, y: number) => {
    const m = glowMat(C["5a6988"], 0.4);
    mech.add(box(0.8, 0.8, 0.4, m, x, y, MECH_Z - 0.5));
    testLamps.push(m);
  };
  const { rail1, rail2 } = MECH;
  // the entry chute under the slot
  mech.add(box(0.3, 2.6, 1.2, steel, MECH.entry[0] - 1.2, MECH.entry[1] - 0.2, MECH_Z));
  mech.add(box(0.3, 1.6, 1.2, steel, MECH.entry[0] + 1.2, MECH.entry[1] + 0.3, MECH_Z));
  // rail 1, split at the SIZE gap; walls at both ends
  mech.add(railMesh(rail1.a, railPoint(rail1, MECH.gapAt - 0.08), 0.4, steel));
  mech.add(railMesh(railPoint(rail1, MECH.gapAt + 0.08), rail1.b, 0.4, steel));
  const gp = railPoint(rail1, MECH.gapAt);
  lamp(gp[0], gp[1] + 2.6);
  mech.add(box(0.4, 4.4, 1.2, steel, MECH.wallR + 0.2, 29.6, MECH_Z));
  // rail 2 and the MAGNET: a red U behind the rail, its tips just above a coin; a steel washer jumps up and sticks
  mech.add(railMesh(rail2.a, rail2.b, 0.4, steel));
  const magRed = part(C["e43b44"]);
  parts[1].push(magRed);
  const mp = railPoint(rail2, MECH.magnetAt);
  const magnet = new THREE.Group();
  magnet.position.set(mp[0], mp[1], MECH_Z - 0.9);
  magnet.add(box(3.0, 0.8, 0.8, magRed, 0, 3.9, 0));
  magnet.add(box(0.8, 2.4, 0.8, magRed, -1.1, 2.7, 0));
  magnet.add(box(0.8, 2.4, 0.8, magRed, 1.1, 2.7, 0));
  const magnetGlow = glowMat(C["2ce8f5"], 0.0);
  magnet.add(box(0.8, 0.5, 0.8, magnetGlow, -1.1, 1.3, 0));
  magnet.add(box(0.8, 0.5, 0.8, magnetGlow, 1.1, 1.3, 0));
  mech.add(magnet);
  lamp(mp[0] - 2.4, mp[1] + 3.0);
  mech.add(box(0.4, 3.6, 1.2, steel, MECH.wallL - 0.2, 25.6, MECH_Z));
  // WEIGHT: the cradle, a balance on a pivot; a real coin tips its left end down to CASH
  const brass = part(C["feae34"]);
  parts[2].push(brass);
  const cradle = new THREE.Group();
  cradle.position.set(MECH.cradle[0], MECH.cradle[1], MECH_Z);
  cradle.add(box(MECH.cradleHalf * 2, 0.35, 1.2, brass, 0, 0, 0));
  cradle.add(box(0.35, 0.9, 1.2, brass, -MECH.cradleHalf + 0.15, 0.45, 0));
  cradle.add(box(1.0, 1.0, 0.7, mat(C["5a6988"]), 1.5, -0.6, 0)); // counterweight
  mech.add(cradle);
  mech.add(box(0.5, 1.8, 0.5, steel, MECH.cradle[0], MECH.cradle[1] - 1.0, MECH_Z - 0.4));
  lamp(MECH.cradle[0] + 0.2, MECH.cradle[1] + 2.2);
  // CASH (green chute and box) and RETURN (the red slide behind, a red box, a chute out to the cup)
  const cashGlow = glowMat(C["3e8948"], 0.4);
  const green = part(C["63c74d"]), retRed = part(C["a22633"]);
  parts[3].push(green, retRed);
  mech.add(railMesh([MECH.cradle[0] - 2.6, MECH.cradle[1] - 1.2], [MECH.cash[0] - 1.2, MECH.cash[1] + 2.0], 0.3, green));
  mech.add(box(0.3, 2.8, 2.0, cashGlow, MECH.cash[0] - 1.7, MECH.cash[1], MECH_Z));
  mech.add(box(0.3, 2.8, 2.0, cashGlow, MECH.cash[0] + 1.7, MECH.cash[1], MECH_Z));
  mech.add(box(3.7, 0.3, 2.0, cashGlow, MECH.cash[0], MECH.cash[1] - 1.4, MECH_Z));
  mech.add(box(3.4, 2.4, 0.3, cashGlow, MECH.cash[0], MECH.cash[1] - 0.1, MECH_Z + 1.0));
  mech.add(railMesh(MECH.slide.a, MECH.slide.b, 0.3, retRed, DEEP_Z, 0.9));
  mech.add(box(1.8, 2.6, 1.4, retRed, MECH.ret[0], MECH.ret[1] - 0.6, DEEP_Z));
  for (let k = 0; k < 3; k++) { // coins already in the cash box
    const c = coinMesh(C["feae34"], 0.7);
    c.rotation.set(-Math.PI / 2 + 0.2, 0, 0);
    c.position.set(MECH.cash[0] - 0.8 + k * 0.8, MECH.cash[1] - 0.9 + k * 0.1, MECH_Z + 0.2);
    mech.add(c);
  }

  // the pieces that go through it
  const washer = new THREE.Group();
  washer.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.3, 6, 16), mat(C["c0cbdc"], { metalness: 0.7, roughness: 0.3 })));
  const pieces: Record<Kind, THREE.Group> = {
    coin: coinMesh(C["feae34"]), washer, small: coinMesh(C["f77622"], 0.55), token: coinMesh(C["0099db"], 0.75), slug: coinMesh(C["8b9bb4"]),
  };
  for (const g of Object.values(pieces)) scene.add(g);

  const mechLight = new THREE.PointLight(C["ffffff"], 50, 26, 1.4);
  mechLight.position.set(PCX, 30, FRONT + 4);
  machine.add(mechLight);
  const frontLight = new THREE.PointLight(C["ead4aa"], 70, 70, 1.5);
  frontLight.position.set(6, 30, 30);
  scene.add(frontLight);

  return {
    renderer, scene, camera, b4Spiral, b4Bags, pieces, magnetGlow, testLamps, cradle, flap, winGlass, header, frontLight, leds, arrows,
    cashGlow, parts, keys, display: { tex: dtex, g: dg, text: "" },
  };
}

// ---------------------------------------------------------------- per-frame pose (all from the timeline)
type V3 = [number, number, number];
export type Cam = { pos: V3; target: V3; fov?: number };
export type Pose = {
  cam: { from: Cam; to: Cam; t: number };
  plate: number; piece: { k: Kind; p: V3; spin: number } | null; magnet: number; lamps: string[]; cradle: number; spiral: number;
  bags: { v: number; p: V3; r: V3 }[]; flap: number; display: string; displayFlash: number; keyFlash: { B: number; 4: number };
  header: number; leds: number; arrows: number; cash: number; partFlash: number[];
};
const LAMP: Record<string, string> = { off: C["5a6988"], green: C["63c74d"], red: C["ff0044"] };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function drawDisplay(S: VendScene, text: string, flash: number) {
  const key = `${text}|${Math.round(flash * 4)}`;
  if (S.display.text === key) return;
  S.display.text = key;
  const g = S.display.g;
  g.fillStyle = `#${PALETTE[flash > 0.25 ? 26 : 25]}`;
  g.fillRect(0, 0, 96, 32);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '16px "Press Start 2P"';
  g.fillStyle = `#${PALETTE[text === "2FOR1" ? 11 : text.startsWith("B") ? 19 : 12]}`;
  g.fillText(text === "2FOR1" ? "2FOR1" : text, 48, 17);
  S.display.tex.needsUpdate = true;
}

export function applyPose(S: VendScene, p: Pose) {
  const { from, to, t } = p.cam;
  S.camera.fov = mix(from.fov ?? 34, to.fov ?? 34, t);
  S.camera.position.set(mix(from.pos[0], to.pos[0], t), mix(from.pos[1], to.pos[1], t), mix(from.pos[2], to.pos[2], t));
  S.camera.lookAt(mix(from.target[0], to.target[0], t), mix(from.target[1], to.target[1], t), mix(from.target[2], to.target[2], t));
  S.camera.updateProjectionMatrix();
  S.winGlass.opacity = 0.04 + 0.3 * p.plate;
  for (const [k, g] of Object.entries(S.pieces)) {
    const on = p.piece?.k === k;
    g.visible = on;
    if (on) { g.position.set(...p.piece!.p); g.rotation.set(0, 0, -p.piece!.spin); }
  }
  S.magnetGlow.emissiveIntensity = 1.4 * p.magnet;
  S.testLamps.forEach((m, i) => {
    const c = new THREE.Color(LAMP[p.lamps[i] ?? "off"]);
    m.color.copy(c); m.emissive.copy(c);
    m.emissiveIntensity = p.lamps[i] === "off" ? 0.3 : 1.6;
  });
  S.cradle.rotation.z = p.cradle;
  S.b4Spiral.rotation.z = -p.spiral * Math.PI * 2;
  p.bags.forEach((b, i) => {
    const g = S.b4Bags[i];
    g.visible = b.v > 0;
    g.position.set(...b.p);
    g.rotation.set(...b.r);
  });
  S.flap.rotation.x = -p.flap;
  drawDisplay(S, p.display, p.displayFlash);
  for (const k of ["B", 4] as const) {
    const m = S.keys[k];
    m.emissive = new THREE.Color(C["fee761"]);
    m.emissiveIntensity = 1.5 * p.keyFlash[k];
  }
  S.header.emissiveIntensity = 0.7 + 0.9 * p.header;
  S.frontLight.intensity = 62 + 10 * p.header;
  S.leds.emissiveIntensity = 0.15 + 2.0 * p.leds;
  S.arrows.emissiveIntensity = 0.15 + 2.2 * p.arrows;
  S.cashGlow.emissiveIntensity = 0.25 + 1.2 * p.cash;
  S.parts.forEach((ms, i) => ms.forEach((m) => { m.emissiveIntensity = 0.9 * p.partFlash[i]; }));
}

/** world -> overlay pixel position (for HUD labels pinned to 3D parts) */
export function project(S: VendScene, v: readonly [number, number, number], w: number, h: number): [number, number] {
  const q = new THREE.Vector3(...v).project(S.camera);
  return [Math.round(((q.x + 1) / 2) * w), Math.round(((1 - q.y) / 2) * h)];
}
