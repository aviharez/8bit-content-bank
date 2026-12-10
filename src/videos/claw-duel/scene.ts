import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";

// World units. One twin claw cabinet: x right, y up, z toward the camera. The red half is x < 0, the blue half x > 0,
// split by a glass divider at x = 0. Each half has its own claw gantry, prize pile and prize chute (front outer corner).
export const CAB = { x: 21, z: 11, baseTop: 14, glassTop: 42, marqueeTop: 51 };
export const RAIL_Y = 40.6; // the gantry rails
export const CHUTE = { x0: 12.5, x1: 19.8, z0: 2.5, z1: 10.2, wall: 5.5 }; // |x| range of the chute in each half
export const SIDE = { red: -1, blue: 1 } as const;
export type Side = keyof typeof SIDE;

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
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const glowMat = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = shadow;
  return b;
}
/** A box given by its corners. */
const span = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material, shadow = true) =>
  box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, shadow);

// A small deterministic random source (mulberry32): the pile is laid out once from a fixed seed.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- prizes: chunky plush bears and two-tone capsules
const PLUSH = ["f6757a", "feae34", "63c74d", "b55088", "ffffff", "2ce8f5", "fee761", "f77622", "68386c"] as const;
export const CLAW_S = 1.55; // the claw is the hero: drawn larger than life
export function makeBear(color: string, scale = 1) {
  const g = new THREE.Group();
  const fur = mat(color, { roughness: 0.95, emissive: new THREE.Color(color), emissiveIntensity: 0.32 });
  const dark = mat(C["181425"]);
  const muzzle = mat(C["ead4aa"], { roughness: 0.95 });
  g.add(box(2.6, 2.4, 2.2, fur, 0, 1.2, 0));
  g.add(box(2.4, 2.2, 2.2, fur, 0, 3.4, 0.1));
  g.add(box(0.8, 0.8, 0.6, fur, -1.0, 4.6, 0.1), box(0.8, 0.8, 0.6, fur, 1.0, 4.6, 0.1));
  g.add(box(1.0, 0.7, 0.4, muzzle, 0, 3.0, 1.3));
  g.add(box(0.35, 0.35, 0.2, dark, -0.55, 3.8, 1.25, false), box(0.35, 0.35, 0.2, dark, 0.55, 3.8, 1.25, false));
  g.add(box(0.8, 0.9, 0.9, fur, -1.5, 1.6, 0.5), box(0.8, 0.9, 0.9, fur, 1.5, 1.6, 0.5)); // arms
  g.scale.setScalar(scale);
  return g;
}
export function makeCapsule(color: string, scale = 1) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { roughness: 0.3 }));
  const bot = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(C["c0cbdc"], { roughness: 0.3 }));
  top.castShadow = bot.castShadow = top.receiveShadow = bot.receiveShadow = true;
  g.add(top, bot);
  g.scale.setScalar(scale);
  return g;
}

// ---------------------------------------------------------------- the claw: hub, cable and three hinged prongs
export type Claw = {
  bridge: THREE.Group; // moves along x on the rails
  carriage: THREE.Group; // moves along z on the bridge
  cable: THREE.Mesh; // scaled in y to reach the claw
  claw: THREE.Group; // hangs on the cable; y set per frame
  prongs: THREE.Group[]; // rotation about their hinge opens / closes them
  lamp: THREE.Mesh; // a light on the hub, team coloured
};
function makeClaw(side: Side, team: string): Claw {
  const chrome = mat(C["c0cbdc"], { roughness: 0.3, metalness: 0.3, emissive: new THREE.Color(C["8b9bb4"]), emissiveIntensity: 0.35 });
  const steel = mat(C["8b9bb4"], { roughness: 0.4, metalness: 0.4 });
  const bridge = new THREE.Group();
  bridge.add(box(1.6, 1.0, 2 * CAB.z - 2, steel, 0, RAIL_Y + 0.5, 0));
  const carriage = new THREE.Group();
  carriage.add(box(2.8, 1.6, 2.8, chrome, 0, RAIL_Y - 0.4, 0));
  bridge.add(carriage);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 5), mat(C["262b44"]));
  cable.castShadow = true;
  carriage.add(cable);
  const claw = new THREE.Group();
  claw.scale.setScalar(CLAW_S);
  carriage.add(claw);
  // hub: a short drum with a team-coloured ring light
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.6, 10), chrome);
  hub.castShadow = true;
  claw.add(hub);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.5, 10), glowMat(team, 0.9));
  lamp.position.y = -0.7;
  claw.add(lamp);
  const prongs: THREE.Group[] = [];
  for (let k = 0; k < 3; k++) {
    const arm = new THREE.Group(); // turned to face its direction
    arm.rotation.y = (k * 2 * Math.PI) / 3 + (side === "red" ? 0 : Math.PI / 3);
    claw.add(arm);
    const hinge = new THREE.Group(); // rotation.x opens it outward (towards +z of the arm)
    hinge.position.set(0, -0.9, 0.9);
    arm.add(hinge);
    hinge.add(box(0.9, 4.4, 0.9, chrome, 0, -2.2, 0)); // upper finger
    const tip = new THREE.Group();
    tip.position.set(0, -4.3, 0);
    tip.rotation.x = -0.75; // the hooked tip bends in
    tip.add(box(0.9, 2.2, 0.9, chrome, 0, -1.1, 0));
    tip.add(box(1.1, 0.7, 1.2, mat(team, { roughness: 0.4 }), 0, -2.2, 0)); // team-coloured rubber tips
    hinge.add(tip);
    prongs.push(hinge);
  }
  return { bridge, carriage, cable, claw, prongs, lamp };
}

/** Pose one claw: x, z on the gantry (half-local, x from the half's centre), hang = cable length, open 0..1. */
export function poseClaw(c: Claw, side: Side, x: number, z: number, hang: number, open: number) {
  c.bridge.position.x = SIDE[side] * 10.5 + x;
  c.carriage.position.z = z;
  c.cable.scale.y = hang;
  c.cable.position.y = RAIL_Y - 1.2 - hang / 2;
  c.claw.position.y = RAIL_Y - 1.2 - hang - 0.9 * CLAW_S;
  for (const p of c.prongs) p.rotation.x = 0.1 + 0.75 * open;
}

export type ClawScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  claws: Record<Side, Claw>;
  bulbs: Record<Side, THREE.MeshStandardMaterial[]>; // 3 score lamps per side on the marquee
  prizes: THREE.Group[]; // the prizes that move (one per PrizeDef, in order); the rest of the pile is fixed
  inner: Record<Side, THREE.PointLight>; // the light inside each glass box
  roof: Record<Side, THREE.MeshStandardMaterial>; // the glowing roof panel of each box (tinted by the chord)
  edge: Record<Side, THREE.MeshStandardMaterial>; // the yellow marquee edges (flash on the kick)
  marquee: Record<Side, THREE.MeshStandardMaterial>; // the marquee body (floods on the off-beats, the win, a jackpot)
  chaser: Record<Side, THREE.MeshStandardMaterial[]>; // the chaser lights along the control ledge (hats)
  flap: Record<Side, THREE.Mesh>; // the prize door flap (swings when a prize lands)
};
export type PrizeDef = { id: string; side: Side; kind: "bear" | "capsule"; color: string; scale: number };

export function buildScene(width: number, height: number, defs: PrizeDef[] = []): ClawScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(30, width / height, 1, 600);

  // an arcade at night: dim cool fill, a warm key from above-front, and light from inside each glass box
  scene.add(new THREE.HemisphereLight(C["8b9bb4"], C["181425"], 0.55));
  const key = new THREE.DirectionalLight(C["ead4aa"], 1.1);
  key.position.set(25, 70, 60);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -50, right: 50, top: 70, bottom: -20, near: 1, far: 220 });
  scene.add(key);
  const inner = {} as Record<Side, THREE.PointLight>;
  for (const s of ["red", "blue"] as Side[]) {
    const l = new THREE.PointLight(C["ffffff"], 65, 45, 1.4);
    l.position.set(SIDE[s] * 10.5, 38, 4);
    scene.add(l);
    inner[s] = l;
    const spill = new THREE.PointLight(s === "red" ? C["e43b44"] : C["0099db"], 70, 70, 1.4);
    spill.position.set(SIDE[s] * 18, 6, 22);
    scene.add(spill);
  }

  // ---------------------------------------------------------------- the room: patterned carpet, a back wall of games
  const carpet = tex(32, 32, (g) => {
    g.fillStyle = hex(24); g.fillRect(0, 0, 32, 32);
    const dots: [number, number, number][] = [[3, 4, 28], [19, 9, 17], [10, 21, 11], [26, 25, 28], [6, 14, 12], [22, 2, 10]];
    for (const [x, y, c] of dots) { g.fillStyle = hex(c); g.fillRect(x, y, 2, 2); g.fillRect(x + 2, y + 2, 1, 1); }
    g.fillStyle = hex(23); for (let k = 0; k < 32; k += 8) g.fillRect(k, (k * 3) % 32, 4, 1);
  }, 14, 10);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(240, 160), mat(C["ffffff"], { map: carpet, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 20);
  floor.receiveShadow = true;
  scene.add(floor);
  // back wall: dark bricks, a neon "PRIZE ZONE" sign in a pink tube frame, a chaser of bulbs along the top
  const bricks = tex(32, 16, (g) => {
    g.fillStyle = hex(24); g.fillRect(0, 0, 32, 16);
    g.fillStyle = hex(23);
    for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? 4 : 0; x < 32; x += 8) g.fillRect(x, y, 7, 3);
  }, 18, 16);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(300, 160), mat(C["ffffff"], { map: bricks, roughness: 1 }));
  wall.position.set(0, 70, -45);
  wall.receiveShadow = true;
  scene.add(wall);
  const sign = tex(160, 28, (g) => {
    g.clearRect(0, 0, 160, 28);
    g.font = '16px "Press Start 2P"';
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.fillStyle = hex(18); g.fillText("PRIZE ZONE", 80, 15);
  });
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 6), new THREE.MeshBasicMaterial({ map: sign, transparent: true }));
  signMesh.position.set(-4, 59, -44.6);
  scene.add(signMesh);
  const pink = glowMat(C["f6757a"], 1.2);
  scene.add(span(-23, 15, 63.6, 64.3, -44.8, -44.2, pink, false), span(-23, 15, 54, 54.7, -44.8, -44.2, pink, false));
  scene.add(span(-23.7, -23, 54, 64.3, -44.8, -44.2, pink, false), span(15, 15.7, 54, 64.3, -44.8, -44.2, pink, false));
  for (const [x, c] of [[-30, "feae34"], [22, "63c74d"]] as const) { // neon stars either side of the sign
    scene.add(span(x - 3, x + 3, 58.6, 59.4, -44.8, -44.2, glowMat(C[c], 1.2), false));
    scene.add(span(x - 0.4, x + 0.4, 56, 62, -44.8, -44.2, glowMat(C[c], 1.2), false));
  }
  const signLight = new THREE.PointLight(C["2ce8f5"], 80, 60, 1.3);
  signLight.position.set(-4, 58, -36);
  scene.add(signLight);
  for (let k = 0; k < 30; k++) { // bulb chaser
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 4), glowMat(k % 2 ? C["feae34"] : C["f6757a"], 1.0));
    b.position.set(-87 + k * 6, 84, -44);
    scene.add(b);
  }
  scene.add(span(-150, 150, 40, 41, -44.8, -44.2, glowMat(C["b55088"], 0.9), false)); // a neon strip at the wall's waist

  // ceiling spots: hanging cans throwing warm pools on the carpet (no visible beams: the owner asked to drop them)
  for (const [x, z, c] of [[-28, 14, "ead4aa"], [0, 22, "ffffff"], [28, 14, "ead4aa"]] as const) {
    const top = 96;
    scene.add(span(x - 2.4, x + 2.4, top - 3, top, z - 2.4, z + 2.4, mat(C["3a4466"])));
    scene.add(span(x - 0.3, x + 0.3, top, top + 20, z - 0.3, z + 0.3, mat(C["262b44"])));
    const spot = new THREE.SpotLight(C[c], 900, 140, 0.24, 0.6, 1.4);
    spot.position.set(x, top - 3, z);
    spot.target.position.set(x, 0, z);
    scene.add(spot, spot.target);
  }

  // neighbours: a video cabinet on the left, another (purple) claw machine on the right, more games in the dark behind
  const scr = ["2ce8f5", "63c74d", "feae34", "b55088", "f77622", "0099db"] as const;
  const video = (x: number, z: number, body: string, screen: string, marquee: string, yaw: number) => {
    const g = new THREE.Group();
    g.add(span(-8, 8, 0, 52, -7, 7, mat(body)));
    g.add(span(-6.5, 6.5, 30, 44, 7, 7.4, glowMat(screen, 0.9), false));
    g.add(span(-8, 8, 46, 52, 7, 7.6, glowMat(marquee, 0.8), false));
    g.add(span(-7, 7, 14, 16.5, 7, 12, mat(C["262b44"])));
    g.add(span(-3, -1.6, 16.5, 19, 9, 10.4, glowMat(C["e43b44"], 0.8), false), span(1.6, 3, 16.5, 17.3, 9, 10.4, glowMat(C["fee761"], 0.8), false));
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    scene.add(g);
    const l = new THREE.PointLight(screen, 60, 40, 1.4);
    l.position.set(x + Math.sin(yaw) * 14, 36, z + Math.cos(yaw) * 14);
    scene.add(l);
  };
  video(-31, -22, C["3a4466"], C["2ce8f5"], C["feae34"], 0.35);
  video(-50, -30, C["262b44"], C["63c74d"], C["f77622"], 0.15);
  video(50, -30, C["262b44"], C["feae34"], C["b55088"], -0.15);
  { // the purple claw machine on the right
    const g = new THREE.Group();
    g.add(span(-10, 10, 0, 14, -10, 10, mat(C["68386c"])));
    g.add(span(-10, 10, 14, 15, -10, 10, mat(C["262b44"])));
    for (const x of [-10, 10]) for (const z of [-10, 10]) g.add(span(x - 0.6, x + 0.6, 14, 40, z - 0.6, z + 0.6, mat(C["c0cbdc"], { roughness: 0.3 })));
    g.add(span(-10, 10, 40, 48, -10, 10.6, mat(C["b55088"])));
    g.add(span(-10, 10, 40.4, 41, 10.6, 11, glowMat(C["2ce8f5"], 0.9), false));
    g.add(span(-9.4, 9.4, 15, 39, -10, -9.4, glowMat(C["68386c"], 0.4)));
    for (let k = 0; k < 7; k++) g.add(span(-8 + k * 2.4, -6.2 + k * 2.4, 15, 17 + (k % 3), -6 + (k % 2) * 4, -4 + (k % 2) * 4, mat(C[scr[k % 6]])));
    g.position.set(33, 10, -22);
    g.rotation.y = -0.3;
    scene.add(g);
    const l = new THREE.PointLight(C["b55088"], 70, 45, 1.4);
    l.position.set(31, 40, -8);
    scene.add(l);
  }

  // ---------------------------------------------------------------- the cabinet
  const team = { red: C["e43b44"], blue: C["0099db"] } as const;
  const teamDark = { red: C["a22633"], blue: C["124e89"] } as const;
  const chrome = mat(C["c0cbdc"], { roughness: 0.3, metalness: 0.5 });
  const black = mat(C["181425"]);
  const navy = mat(C["262b44"]);
  const roof = {} as Record<Side, THREE.MeshStandardMaterial>, edge = {} as Record<Side, THREE.MeshStandardMaterial>;
  const marquee = {} as Record<Side, THREE.MeshStandardMaterial>, flap = {} as Record<Side, THREE.Mesh>;
  const chaser = { red: [] as THREE.MeshStandardMaterial[], blue: [] as THREE.MeshStandardMaterial[] };
  for (const s of ["red", "blue"] as Side[]) {
    const sx = SIDE[s];
    const x0 = sx < 0 ? -CAB.x : 0.6, x1 = sx < 0 ? -0.6 : CAB.x;
    const body = mat(team[s], { roughness: 0.6 });
    const trim = mat(teamDark[s], { roughness: 0.6 });
    // base: team-coloured body with a darker kick plate and a chrome edge
    scene.add(span(x0, x1, 2, CAB.baseTop, -CAB.z, CAB.z, body));
    scene.add(span(x0, x1, 0, 2, -CAB.z + 0.5, CAB.z - 0.5, black));
    scene.add(span(x0, x1, CAB.baseTop - 0.6, CAB.baseTop, CAB.z, CAB.z + 0.4, chrome));
    // the prize door on the front, under the chute: dark opening, a swinging flap, chrome frame
    const cx = sx * (CHUTE.x0 + CHUTE.x1) / 2;
    scene.add(span(cx - 3.4, cx + 3.4, 3, 9.4, CAB.z, CAB.z + 0.3, chrome));
    scene.add(span(cx - 2.8, cx + 2.8, 3.5, 8.8, CAB.z + 0.05, CAB.z + 0.4, black));
    flap[s] = span(cx - 2.6, cx + 2.6, 5.4, 8.6, CAB.z + 0.4, CAB.z + 0.6, mat(C["5a6988"], { roughness: 0.3 }));
    scene.add(flap[s]);
    // the "PUSH" stripe over the door and a coin slot near the middle
    scene.add(span(cx - 2.6, cx + 2.6, 4.2, 4.8, CAB.z + 0.4, CAB.z + 0.65, trim));
    const coinX = sx * 4.5;
    scene.add(span(coinX - 1.4, coinX + 1.4, 4, 9, CAB.z, CAB.z + 0.4, navy));
    scene.add(span(coinX - 0.25, coinX + 0.25, 6.4, 8.2, CAB.z + 0.4, CAB.z + 0.5, glowMat(C["feae34"], 0.8), false));
    // control ledge with joystick and button
    scene.add(span(x0 + 0.4, x1 - 0.4, 11.5, CAB.baseTop - 0.6, CAB.z, CAB.z + 5, trim));
    scene.add(span(x0 + 0.4, x1 - 0.4, CAB.baseTop - 0.6, CAB.baseTop - 0.2, CAB.z, CAB.z + 5, navy));
    for (let k = 0; k < 8; k++) { // chaser lights along the ledge's front edge
      const m = new THREE.MeshStandardMaterial({ color: C["3a4466"], emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0, roughness: 0.4 });
      const bx = x0 + 1.6 + (k * (x1 - x0 - 3.2)) / 7;
      scene.add(span(bx - 0.6, bx + 0.6, 12.0, 13.0, CAB.z + 5, CAB.z + 5.3, m, false));
      chaser[s].push(m);
    }
    const jx = sx * 13;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3, 6), chrome);
    stick.position.set(jx, CAB.baseTop + 1.1, CAB.z + 2.6);
    stick.castShadow = true;
    scene.add(stick);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), mat(team[s], { roughness: 0.3 }));
    ball.position.set(jx, CAB.baseTop + 2.8, CAB.z + 2.6);
    ball.castShadow = true;
    scene.add(ball);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.7, 12), glowMat(C["fee761"], 0.6));
    btn.position.set(sx * 6, CAB.baseTop - 0.1, CAB.z + 2.6);
    scene.add(btn);

    // the glass box: inner back and side walls, a floor, chrome posts, glass shines
    const backArt = tex(32, 32, (g) => {
      g.fillStyle = s === "red" ? hex(5) : hex(15); g.fillRect(0, 0, 32, 32);
      g.fillStyle = s === "red" ? hex(7) : hex(16);
      for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < 32; x += 8) { g.fillRect(x + 2, y + 1, 1, 5); g.fillRect(x, y + 3, 5, 1); }
    }, 3, 4);
    scene.add(span(x0, x1, CAB.baseTop, CAB.glassTop, -CAB.z, -CAB.z + 0.6, mat(C["ffffff"], { map: backArt, roughness: 0.9 })));
    const sideX = sx < 0 ? -CAB.x : CAB.x - 0.6;
    scene.add(span(sideX, sideX + 0.6, CAB.baseTop, CAB.glassTop, -CAB.z, CAB.z, trim));
    scene.add(span(x0, x1, CAB.baseTop - 0.2, CAB.baseTop + 0.6, -CAB.z, CAB.z, navy));
    // the prize chute: an open-topped clear bin in the front outer corner, a dark hole in the floor
    const c0 = sx < 0 ? -CHUTE.x1 : CHUTE.x0, c1 = sx < 0 ? -CHUTE.x0 : CHUTE.x1;
    scene.add(span(c0, c1, CAB.baseTop + 0.62, CAB.baseTop + 0.7, CHUTE.z0, CHUTE.z1, black, false));
    const clear = mat(C["2ce8f5"], { roughness: 0.2, transparent: true, opacity: 0.35 });
    const inner = sx < 0 ? c1 : c0;
    scene.add(span(inner - 0.2, inner + 0.2, CAB.baseTop, CAB.baseTop + CHUTE.wall, CHUTE.z0, CHUTE.z1, clear, false));
    scene.add(span(c0, c1, CAB.baseTop, CAB.baseTop + CHUTE.wall, CHUTE.z0 - 0.2, CHUTE.z0 + 0.2, clear, false));
    scene.add(span(inner - 0.3, inner + 0.3, CAB.baseTop + CHUTE.wall, CAB.baseTop + CHUTE.wall + 0.4, CHUTE.z0, CHUTE.z1, chrome));
    scene.add(span(c0, c1, CAB.baseTop + CHUTE.wall, CAB.baseTop + CHUTE.wall + 0.4, CHUTE.z0 - 0.3, CHUTE.z0 + 0.3, chrome));
    for (let k = 0; k < 6; k++) { // a yellow/black striped lip along the chute's front edge, so the target reads
      const t0 = c0 + (k * (c1 - c0)) / 6;
      scene.add(span(t0, t0 + (c1 - c0) / 6, CAB.baseTop + CHUTE.wall + 0.4, CAB.baseTop + CHUTE.wall + 1.0, CHUTE.z0 - 0.35, CHUTE.z0 + 0.35, k % 2 ? black : glowMat(C["feae34"], 0.5)));
    }
    // gantry rails (front and back) and the roof panel with lights
    scene.add(span(x0, x1, RAIL_Y - 0.2, RAIL_Y + 0.6, -CAB.z + 0.6, -CAB.z + 1.6, chrome));
    scene.add(span(x0, x1, RAIL_Y - 0.2, RAIL_Y + 0.6, CAB.z - 1.6, CAB.z - 0.6, chrome));
    scene.add(span(x0, x1, CAB.glassTop - 0.2, CAB.glassTop + 0.8, -CAB.z, CAB.z, navy));
    roof[s] = glowMat(C["ffffff"], 0.6);
    scene.add(span(x0 + 1, x1 - 1, CAB.glassTop - 0.4, CAB.glassTop - 0.2, -CAB.z + 1, CAB.z - 1, roof[s], false));
    // marquee: team colour with a bright edge; three score lamps
    marquee[s] = mat(team[s], { roughness: 0.6, emissive: new THREE.Color(team[s]), emissiveIntensity: 0 });
    edge[s] = glowMat(C["fee761"], 0.8);
    scene.add(span(x0, x1, CAB.glassTop + 0.8, CAB.marqueeTop, -CAB.z, CAB.z + 0.6, marquee[s]));
    scene.add(span(x0, x1, CAB.glassTop + 0.8, CAB.glassTop + 1.4, CAB.z + 0.6, CAB.z + 1.0, edge[s], false));
    scene.add(span(x0, x1, CAB.marqueeTop - 0.6, CAB.marqueeTop, CAB.z + 0.6, CAB.z + 1.0, edge[s], false));
  }
  // corner posts and the middle divider (chrome), the glass shines as thin white streaks
  for (const x of [-CAB.x, 0, CAB.x]) for (const z of [-CAB.z, CAB.z]) {
    scene.add(span(x - 0.6, x + 0.6, CAB.baseTop, CAB.glassTop, z - 0.6, z + 0.6, chrome));
  }
  scene.add(span(-0.6, 0.6, CAB.glassTop, CAB.marqueeTop, -CAB.z, CAB.z + 0.6, chrome));
  scene.add(span(-0.15, 0.15, CAB.baseTop, CAB.glassTop, -CAB.z, CAB.z, mat(C["2ce8f5"], { roughness: 0.2, transparent: true, opacity: 0.18 }), false)); // the glass divider
  const shine = mat(C["ffffff"], { emissive: new THREE.Color(C["ffffff"]), emissiveIntensity: 0.4, transparent: true, opacity: 0.55 });
  for (const [x, y, h] of [[-17, 30, 7], [-15.4, 28, 3], [4, 33, 6], [5.6, 31.5, 3]] as const) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.5, h), shine);
    st.position.set(x, y, CAB.z + 0.7);
    st.rotation.z = -0.6;
    scene.add(st);
  }

  // score lamps: three per side across the marquee front
  const bulbs = { red: [] as THREE.MeshStandardMaterial[], blue: [] as THREE.MeshStandardMaterial[] };
  for (const s of ["red", "blue"] as Side[]) for (let k = 0; k < 3; k++) {
    const m = new THREE.MeshStandardMaterial({ color: C["5a6988"], emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0, roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), m);
    const x = SIDE[s] * (4.5 + k * 5);
    b.position.set(x, (CAB.glassTop + CAB.marqueeTop) / 2 + 0.4, CAB.z + 1.0);
    scene.add(b);
    bulbs[s].push(m);
  }

  // the prize piles: bears and capsules, seeded, heaped higher towards the back and away from the chute
  const rnd = rng(7);
  for (const s of ["red", "blue"] as Side[]) {
    const sx = SIDE[s];
    for (let k = 0; k < 56; k++) {
      const lx = -8.6 + rnd() * 17.2, lz = -9 + rnd() * 17;
      const ax = sx * (10.5 + lx);
      if (Math.abs(ax) > CHUTE.x0 - 2.6 && lz > CHUTE.z0 - 3.2) continue; // keep the chute clear
      const color = C[PLUSH[Math.floor(rnd() * PLUSH.length)]];
      const layer = rnd() < 0.5 ? 2.4 : 0;
      const p = rnd() < 0.62 ? makeBear(color, 0.95) : makeCapsule(color, 1.0);
      p.position.set(ax, CAB.baseTop + 0.6 + layer + (p.children.length > 2 ? 0 : 1.4), lz);
      p.rotation.set((rnd() - 0.5) * 0.5, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.5);
      scene.add(p);
    }
  }

  const claws = { red: makeClaw("red", team.red), blue: makeClaw("blue", team.blue) };
  scene.add(claws.red.bridge, claws.blue.bridge);
  const prizes = defs.map((d) => (d.kind === "bear" ? makeBear((C as Record<string, string>)[d.color], d.scale) : makeCapsule((C as Record<string, string>)[d.color], d.scale)));
  for (const p of prizes) scene.add(p);

  return { renderer, scene, camera, claws, bulbs, prizes, inner, roof, edge, marquee, chaser, flap };
}
