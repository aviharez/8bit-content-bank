import * as THREE from "three";
import { C } from "../../lib/palette";

// World units are maze tiles. The maze lies flat on a table (y = 0 is the floor of the maze): tile (row r, col c) is
// centred on x = c + 0.5 - COLS / 2, z = r + 0.5 - ROWS / 2, so the start room is at the far end (top of the frame)
// and the finish near the camera. The table stands in a dark arcade room lit by neon strips and wall screens.
export const WALL_H = 0.7, FLOOD_H = 0.5, FLOOR_T = 0.12;
export const BALL_COLORS = { red: C["e43b44"], blue: C["0099db"], yellow: C["fee761"], green: C["63c74d"] } as const;
export const BALL_LIT = { red: C["f6757a"], blue: C["2ce8f5"], yellow: C["ffffff"], green: C["ffffff"] } as const;
export type Name = keyof typeof BALL_COLORS;
export const NAMES: Name[] = ["red", "blue", "yellow", "green"];
export const TRAIL = 6;
export const N_SPARKS = 90;

const std = (c: string, rough = 0.7, metal = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
const basic = (c: string) => new THREE.MeshBasicMaterial({ color: c });
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
}

export type MazeScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  tileX: (c: number) => number; tileZ: (r: number) => number;
  gates: THREE.Mesh[]; bricks: Map<string, { group: THREE.Group; mats: THREE.MeshStandardMaterial[] }>;
  flood: Map<string, THREE.Mesh>; floodMat: THREE.MeshStandardMaterial; floodTop: THREE.MeshBasicMaterial;
  balls: Record<Name, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; light: THREE.PointLight; trail: THREE.Mesh[]; ring: THREE.Mesh; ringMat: THREE.MeshBasicMaterial }>;
  sparks: THREE.Mesh[]; sparkMats: THREE.MeshBasicMaterial[];
  finishLamps: THREE.MeshBasicMaterial[]; neon: THREE.MeshBasicMaterial[];
};

export function buildScene(width: number, height: number, map: string[]): MazeScene {
  const ROWS = map.length, COLS = map[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 200);
  scene.add(new THREE.HemisphereLight(C["c0cbdc"], C["262b44"], 1.3));
  const key = new THREE.DirectionalLight(C["ffffff"], 1.5);
  key.position.set(-6, 14, 8);
  scene.add(key);

  const tileX = (c: number) => c + 0.5 - COLS / 2, tileZ = (r: number) => r + 0.5 - ROWS / 2;

  // the room: a dark floor far below with a neon grid, wall screens behind the start end
  const room = std(C["181425"], 0.9, 0);
  scene.add(box(80, 0.2, 80, room, 0, -6, 0));
  const gridMat = basic(C["3e2731"]);
  for (let i = -20; i <= 20; i++) {
    scene.add(box(80, 0.02, 0.06, gridMat, 0, -5.88, i * 2));
    scene.add(box(0.06, 0.02, 80, gridMat, i * 2, -5.88, 0));
  }
  const neon: THREE.MeshBasicMaterial[] = [];
  for (const [x, col] of [[-9, C["b55088"]], [-3, C["2ce8f5"]], [3, C["feae34"]], [9, C["b55088"]]] as const) {
    const scr = basic(col);
    neon.push(scr);
    scene.add(box(4.6, 2.6, 0.2, std(C["262b44"], 0.6, 0.3), x, 1.5, -ROWS / 2 - 6));
    scene.add(box(4.0, 2.0, 0.1, scr, x, 1.5, -ROWS / 2 - 5.85));
  }
  // the table under the maze, with a neon strip around its edge
  const tableMat = std(C["3e2731"], 0.8, 0.1);
  scene.add(box(COLS + 1.2, 0.8, ROWS + 1.2, tableMat, 0, -0.45, 0));
  for (let k = 0; k < 4; k++) neon.push(basic(C["b55088"]));
  scene.add(box(COLS + 1.3, 0.08, 0.08, neon[4], 0, -0.1, ROWS / 2 + 0.62));
  scene.add(box(COLS + 1.3, 0.08, 0.08, neon[5], 0, -0.1, -ROWS / 2 - 0.62));
  scene.add(box(0.08, 0.08, ROWS + 1.3, neon[6], COLS / 2 + 0.62, -0.1, 0));
  scene.add(box(0.08, 0.08, ROWS + 1.3, neon[7], -COLS / 2 - 0.62, -0.1, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(0.5, 6, 0.5, tableMat, sx * (COLS / 2 + 0.2), -3.3, sz * (ROWS / 2 + 0.2)));

  // floor tiles, walls, gate, bricks, finish pad
  const floorA = std(C["c0cbdc"], 0.8, 0.05), floorB = std(C["8b9bb4"], 0.8, 0.05), startMat = std(C["5a6988"], 0.8, 0.05);
  const wallMat = std(C["3a4466"], 0.75, 0.15), capMat = std(C["5a6988"], 0.6, 0.2);
  const gates: THREE.Mesh[] = [];
  const bricks = new Map<string, { group: THREE.Group; mats: THREE.MeshStandardMaterial[] }>();
  const finishLamps: THREE.MeshBasicMaterial[] = [];
  const black = std(C["181425"], 0.6, 0.1), white = std(C["ffffff"], 0.6, 0.1);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = map[r][c], x = tileX(c), z = tileZ(r);
    if (ch === "#") {
      scene.add(box(1, WALL_H, 1, wallMat, x, WALL_H / 2, z));
      scene.add(box(1.0, 0.06, 1.0, capMat, x, WALL_H + 0.03, z));
      continue;
    }
    const fm = ch === "F" ? ((r + c) % 2 ? white : black) : ch === "S" ? startMat : (r + c) % 2 ? floorA : floorB;
    scene.add(box(0.98, FLOOR_T, 0.98, fm, x, -FLOOR_T / 2, z));
    if (ch === "G") {
      const g = box(0.3, WALL_H, 1, std(C["feae34"], 0.4, 0.4), x - 0.35, WALL_H / 2, z);
      for (const dy of [0.2, 0.5]) g.add(box(0.31, 0.1, 1.01, std(C["181425"], 0.5, 0.2), 0, dy - WALL_H / 2, 0));
      scene.add(g);
      gates.push(g);
    }
    if (ch === "B") {
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const mats: THREE.MeshStandardMaterial[] = [];
      for (let row = 0; row < 3; row++) for (let k = 0; k < 2; k++) {
        const m = std(row % 2 ? C["3e8948"] : C["63c74d"], 0.8, 0.05);
        mats.push(m);
        const off = row % 2 ? 0.25 : 0;
        group.add(box(0.46, 0.26, 0.9, m, -0.25 + k * 0.5 + (k ? -off : off) * 0.2, 0.14 + row * 0.28, 0));
      }
      scene.add(group);
      bricks.set(`${r},${c}`, { group, mats });
    }
    if (ch === "F" && r === ROWS - 3 && c === 1) {
      // four place lamps along the wall beside the pad: they light in finishing order
      for (let k = 0; k < 4; k++) {
        const m = basic(C["262b44"]);
        finishLamps.push(m);
        scene.add(box(0.4, 0.3, 0.12, m, tileX(3) + 0.1 + k * 0.55, WALL_H + 0.25, tileZ(ROWS - 1) - 0.3));
      }
    }
  }
  // the flood: one block per tile, raised when its tile floods
  const floodMat = new THREE.MeshStandardMaterial({ color: C["68386c"], emissive: C["68386c"], emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.1 });
  const floodTop = basic(C["b55088"]);
  const flood = new Map<string, THREE.Mesh>();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (map[r][c] === "#" || map[r][c] === "F") continue;
    const m = box(1.001, FLOOD_H, 1.001, floodMat, tileX(c), FLOOD_H / 2, tileZ(r));
    m.add(box(0.9, 0.02, 0.9, floodTop, 0, FLOOD_H / 2 + 0.01, 0));
    m.visible = false;
    scene.add(m);
    flood.set(`${r},${c}`, m);
  }
  // the balls: glossy spheres with a ring of light under them, a fading trail and a small light of their own
  const balls = {} as MazeScene["balls"];
  for (const n of NAMES) {
    const mat = new THREE.MeshStandardMaterial({ color: BALL_COLORS[n], emissive: BALL_COLORS[n], emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.2 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat);
    scene.add(mesh);
    const trail = [...Array(TRAIL).keys()].map((k) => {
      const t = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), basic(BALL_COLORS[n]));
      t.scale.setScalar(0.12 * (1 - k / TRAIL));
      scene.add(t);
      return t;
    });
    const ringMat = new THREE.MeshBasicMaterial({ color: BALL_LIT[n], transparent: true, opacity: 0 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 20), ringMat);
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);
    const light = new THREE.PointLight(BALL_COLORS[n], 2.5, 3.0, 2);
    scene.add(light);
    balls[n] = { mesh, mat, light, trail, ring, ringMat };
  }
  const sparkMats = [...Array(N_SPARKS).keys()].map(() => basic(C["ffffff"]));
  const sparks = sparkMats.map((m) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), m);
    s.visible = false;
    scene.add(s);
    return s;
  });
  return { renderer, scene, camera, tileX, tileZ, gates, bricks, flood, floodMat, floodTop, balls, sparks, sparkMats, finishLamps, neon };
}
