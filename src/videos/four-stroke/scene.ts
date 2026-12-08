import * as THREE from "three";
import { C } from "../../lib/palette";

// World units. x along the row of cylinders, y up, z toward the camera. Cylinder i stands at x = CYL_X(i); its
// crank wheel turns in the x-y plane under it (drawn facing the camera so the rod's swing reads), its piston pin at
// y = r cos(theta) + sqrt(L^2 - r^2 sin^2(theta)). The front half of every cylinder is cut away (z > 0); cylinders
// 2-4 wear a front cover until the block opens.
export const PITCH = 15;
export const CYL_X = (i: number) => -22.5 + PITCH * i;
export const CRANK_R = 4, ROD_L = 12, BORE_R = 5.4, HEAD_Y = 21;
export const PISTON_H = 5, PIN_TO_TOP = 3.6;
export const VALVE_DX = 2.6, VALVE_LIFT = 1.6;
export const pinY = (th: number) => CRANK_R * Math.cos(th) + Math.sqrt(ROD_L ** 2 - (CRANK_R * Math.sin(th)) ** 2);
export const pistonTop = (th: number) => pinY(th) + PIN_TO_TOP;
export const INTAKE_END = (i: number) => new THREE.Vector3(CYL_X(i) - 6.2, 29.5, 0);
export const STACK_END = (i: number) => new THREE.Vector3(CYL_X(i) + 6.4, 31.5, 0);
export const N_BLOBS = 4;

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2, flatShading: true, ...extra });

export type Cyl = {
  piston: THREE.Group; rod: THREE.Mesh; wheel: THREE.Group; pin: THREE.Mesh;
  intake: THREE.Group; exhaust: THREE.Group; plugTip: THREE.MeshStandardMaterial; spark: THREE.Mesh;
  cover: THREE.Group; gas: THREE.Mesh; gasMat: THREE.MeshStandardMaterial;
  boltMats: THREE.MeshStandardMaterial[]; stackMat: THREE.MeshStandardMaterial; top: THREE.Group;
};
export type EngineScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  cyls: Cyl[]; blobs: THREE.Mesh[]; blobMats: THREE.MeshStandardMaterial[]; puffs: THREE.Mesh[]; puffMats: THREE.MeshStandardMaterial[]; blockM: THREE.MeshStandardMaterial; coverM: THREE.MeshStandardMaterial; cutM: THREE.MeshStandardMaterial;
  fire: THREE.PointLight;
};

/** A tube from a to b (box section), for rods, runners and stacks. */
function tube(a: THREE.Vector3, b: THREE.Vector3, w: number, d: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), mat);
  setTube(m, a, b);
  return m;
}
export function setTube(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const len = a.distanceTo(b);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.y = len;
  m.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
}

export function buildScene(width: number, height: number): EngineScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(30, width / height, 1, 600);
  scene.add(new THREE.HemisphereLight(C["c0cbdc"], C["262b44"], 1.3));
  const sun = new THREE.DirectionalLight(C["ead4aa"], 1.5);
  sun.position.set(-30, 50, 60);
  scene.add(sun);
  const fire = new THREE.PointLight(C["f77622"], 0, 40, 1.2);
  fire.position.set(CYL_X(0), 16, 6);
  scene.add(fire);

  // hot-rod red block; the cut faces bright metal so the cutaway reads as cut
  const blockM = std(C["be4a2f"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0 }), darkM = std(C["3e2731"]), cutM = std(C["c0cbdc"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0 }), linerM = std(C["8b9bb4"], { side: THREE.DoubleSide });
  const steelM = std(C["c0cbdc"], { metalness: 0.4 }), rodM = std(C["8b9bb4"], { metalness: 0.4 });
  const intakeM = std(C["0099db"]), coverM = std(C["be4a2f"], { emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0 });
  const stackMat = std(C["c0cbdc"], { metalness: 0.5, emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0 });
  const X0 = CYL_X(0) - PITCH / 2, X1 = CYL_X(3) + PITCH / 2;
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    scene.add(b);
    return b;
  };
  // the block, cut in half: a back wall, walls between the bores, the head on top, the crankcase below
  box(X0, X1, -8, 27, -8, -6, std(C["a22633"]));
  box(X0, X1, 21, 27, -6, 0, blockM);
  box(X0, X1, 21, 27, 0, 0.3, cutM); // the head's cut face
  for (let i = 0; i <= 4; i++) {
    const x = X0 + PITCH * i;
    const xa = x - (i === 0 || i === 4 ? 0 : 1.2) - (i === 0 ? 1.5 : 0), xb = x + (i === 4 ? 1.5 : i === 0 ? 0 : 1.2);
    box(xa, xb, 7, 21, -6, 0, blockM);
    box(xa, xb, 7, 21, 0, 0.3, cutM); // the cut face
  }
  box(X0 - 1.5, X1 + 1.5, -8, -6.5, -6, 3, darkM); // oil pan floor

  const cyls: Cyl[] = [];
  for (let i = 0; i < 4; i++) {
    const cx = CYL_X(i);
    // the bore: back half of the liner
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(BORE_R + 0.3, BORE_R + 0.3, HEAD_Y - 7, 16, 1, true, Math.PI / 2, Math.PI), linerM);
    liner.position.set(cx, (HEAD_Y + 7) / 2, 0);
    scene.add(liner);
    // piston with two dark ring grooves
    const piston = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(BORE_R, BORE_R, PISTON_H, 16), steelM);
    piston.add(body);
    for (const y of [1.1, 0.1]) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(BORE_R + 0.05, BORE_R + 0.05, 0.35, 16), darkM);
      ring.position.y = y;
      piston.add(ring);
    }
    piston.position.x = cx;
    scene.add(piston);
    // crank wheel (a disc with its counterweight), turning in the x-y plane; the rod runs from its pin to the piston pin
    const wheel = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 1.4, 20), rodM);
    disc.rotation.x = Math.PI / 2;
    wheel.add(disc);
    const weight = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.2, 1.6), darkM); // counterweight, opposite the pin
    weight.position.set(0, -3.4, 0.1);
    wheel.add(weight);
    // cylinder 1's pulley: 8 timing bolts, 45 degrees apart (one passes the pointer every quarter stroke)
    const boltMats: THREE.MeshStandardMaterial[] = [];
    if (i === 0) for (let m = 0; m < 8; m++) {
      const bm = std(C["fee761"], { emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0 });
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.6), bm);
      bolt.position.set(-4.6 * Math.sin((m * Math.PI) / 4), 4.6 * Math.cos((m * Math.PI) / 4), 1.0);
      wheel.add(bolt);
      boltMats.push(bm);
    }
    if (i === 0) {
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.0, 0.8), std(C["fee761"]));
      pointer.position.set(cx, 6.6, -0.8);
      scene.add(pointer);
    }
    wheel.position.set(cx, 0, -2);
    scene.add(wheel);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 2.2, 10), steelM);
    pin.rotation.x = Math.PI / 2;
    scene.add(pin);
    const rod = tube(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 1.6, 1.2, rodM);
    scene.add(rod);
    // valves: a stem and a head disc; they sit in the cut plane
    const valve = (dx: number, m: THREE.Material) => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.4, 0.5, 12), m);
      head.position.y = 0.25;
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, 0.5), m);
      stem.position.y = 3;
      g.add(head, stem);
      g.position.set(cx + dx, HEAD_Y, 0.3);
      scene.add(g);
      return g;
    };
    const intake = valve(-VALVE_DX, std(C["2ce8f5"], { metalness: 0.3 }));
    const exhaust = valve(VALVE_DX, std(C["e4a672"], { metalness: 0.3 }));
    // runners: intake up and left (blue), exhaust stack up and right (rust)
    const top = new THREE.Group(); // runners, stack and plug: hidden with the cylinder while its cover is on
    scene.add(top);
    top.add(tube(new THREE.Vector3(cx - VALVE_DX, HEAD_Y + 2, 0), INTAKE_END(i), 2.6, 2.6, intakeM));
    top.add(tube(new THREE.Vector3(cx + VALVE_DX, HEAD_Y + 2, 0), new THREE.Vector3(cx + 6.4, 27.5, 0), 2.6, 2.6, stackMat));
    top.add(tube(new THREE.Vector3(cx + 6.4, 26.5, 0), STACK_END(i), 2.8, 2.8, stackMat));
    // spark plug through the head, its tip in the chamber's roof
    const plugTip = std(C["ffffff"], { emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0 });
    const plug = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3, 1.0), std(C["ead4aa"]));
    plug.position.set(cx, HEAD_Y + 4.5, 0.4);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.7), plugTip);
    tip.position.set(cx, HEAD_Y + 0.5, 0.4);
    top.add(plug, tip);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshBasicMaterial({ color: C["ffffff"] }));
    spark.position.set(cx, HEAD_Y - 0.7, 0.8);
    scene.add(spark);
    // the gas of cylinders 2-4: one block of colour filling the chamber
    const gasMat = std(C["0099db"], { emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.6 });
    const gas = new THREE.Mesh(new THREE.BoxGeometry(BORE_R * 1.7, 1, 4), gasMat);
    gas.position.set(cx, 0, -1);
    scene.add(gas);
    // front cover (cylinders 2-4 until the block opens)
    const cover = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.BoxGeometry(PITCH, 35, 0.6), coverM); // flush with the cut face
    plate.position.set(cx, 9.5, 0.7);
    cover.add(plate);
    for (const y of [24, 14, 2]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(PITCH - 1, 0.8, 0.4), std(C["a22633"]));
      rib.position.set(cx, y, 1.1);
      cover.add(rib);
    }
    scene.add(cover);
    cyls.push({ piston, rod, wheel, pin, intake, exhaust, plugTip, spark, cover, gas, gasMat, boltMats, stackMat, top });
  }

  const blobGeo = new THREE.IcosahedronGeometry(1.35, 0);
  const blobMats = Array.from({ length: N_BLOBS }, () => std(C["2ce8f5"], { emissive: new THREE.Color(C["0099db"]), emissiveIntensity: 0.7 }));
  const blobs = blobMats.map((m) => { const b = new THREE.Mesh(blobGeo, m); scene.add(b); return b; });
  const puffGeo = new THREE.IcosahedronGeometry(1.6, 0);
  const puffMats = Array.from({ length: 10 }, () => std(C["8b9bb4"], { emissive: new THREE.Color(C["5a6988"]), emissiveIntensity: 0.4 }));
  const puffs = puffMats.map((m) => { const p = new THREE.Mesh(puffGeo, m); scene.add(p); return p; });
  return { renderer, scene, camera, cyls, blobs, blobMats, puffs, puffMats, fire, blockM, coverM, cutM };
}
