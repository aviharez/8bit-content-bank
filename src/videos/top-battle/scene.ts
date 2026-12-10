import * as THREE from "three";
import { C } from "../../lib/palette";

// World: y up. The arena is a shallow steel dish centred at the origin, its floor at y = 0.
// Each top stands on its steel tip at (x, floorY(r), z); the body is a lathe profile around its own y axis.
export const ARENA_R = 15;
export const DISH_DEPTH = 2.6;
export const TOP_R = 3.6; // widest radius of a top's body

/** Height of the dish floor at radius r (a gentle bowl, so a top that slows drifts to the centre). */
export const floorY = (r: number) => DISH_DEPTH * Math.min(1, (r / ARENA_R) ** 2);

function tex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export type Top = {
  group: THREE.Group; // position + tilt (precession)
  spinner: THREE.Group; // spins about local y
  paintMat: THREE.MeshStandardMaterial;
  glow: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
};

export type TopScene = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  red: Top;
  blue: Top;
  sparks: THREE.Mesh[];
  sparkMats: THREE.MeshBasicMaterial[];
  hitLight: THREE.PointLight;
  lamps: THREE.MeshStandardMaterial[]; // 16 lamps round the rim (the bass)
  ringMats: THREE.MeshStandardMaterial[]; // the two floor rings (the mid saws)
  shield: THREE.Mesh;
  shieldMat: THREE.MeshStandardMaterial;
  blocks: THREE.Mesh[]; // the intro's targets: a block Red smashes, a block Blue blocks
};
export const LAMPS = 16;

/** A traditional wooden spinning top: steel spike, round-cone body, a ridge at the waist, a knob on top. */
function buildTop(main: string, dark: string, light: string): Top {
  // Paint: bands along the profile (v) and stripes around (u) so the spin reads.
  const paint = tex(32, 32, (g) => {
    g.fillStyle = main; g.fillRect(0, 0, 32, 32);
    g.fillStyle = dark; for (let x = 0; x < 32; x += 8) g.fillRect(x, 6, 4, 14); // stripes on the lower body
    g.fillStyle = C["ead4aa"]; g.fillRect(0, 20, 32, 2); // cream band at the waist
    g.fillStyle = light; g.fillRect(0, 22, 32, 3);
    g.fillStyle = dark; g.fillRect(0, 26, 32, 6); // dark shoulder
  });
  const paintMat = new THREE.MeshStandardMaterial({ map: paint, roughness: 0.5, metalness: 0.1, flatShading: true });
  const steel = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], roughness: 0.35, metalness: 0.6, flatShading: true });
  const wood = new THREE.MeshStandardMaterial({ color: C["e4a672"], roughness: 0.7, flatShading: true });

  // Body profile (r, y), from just above the tip to the top of the shoulder.
  const prof: [number, number][] = [
    [0.55, 1.1], [1.4, 1.7], [2.4, 2.5], [3.2, 3.4], [3.6, 4.3], [3.6, 4.7], [3.3, 5.1], [2.6, 5.6], [1.5, 6.0], [0.9, 6.1],
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 16), paintMat);
  const spinner = new THREE.Group();
  spinner.add(body);
  // Steel spike
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 8), steel);
  spike.rotation.x = Math.PI;
  spike.position.y = 0.6;
  spinner.add(spike);
  // Raw-wood knob on top
  const knob = new THREE.Mesh(
    new THREE.LatheGeometry([[0.9, 6.0], [0.8, 6.6], [0.95, 7.0], [0.7, 7.4], [0.0, 7.5]].map(([r, y]) => new THREE.Vector2(r, y)), 10),
    wood,
  );
  spinner.add(knob);

  // Skill glow ring around the waist (off until a skill fires)
  const glowMat = new THREE.MeshBasicMaterial({ color: light, transparent: true, opacity: 0 });
  const glow = new THREE.Mesh(new THREE.TorusGeometry(TOP_R + 0.9, 0.35, 6, 24), glowMat);
  glow.rotation.x = Math.PI / 2;
  glow.position.y = 4.5;

  const group = new THREE.Group();
  group.add(spinner, glow);
  return { group, spinner, paintMat, glow, glowMat };
}

export function buildScene(width: number, height: number): TopScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["3e2731"]);
  const camera = new THREE.PerspectiveCamera(32, width / height, 1, 400);

  scene.add(new THREE.HemisphereLight(C["c0cbdc"], C["3e2731"], 1.0));
  const key = new THREE.DirectionalLight(C["ead4aa"], 1.6);
  key.position.set(-14, 40, 22);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 });
  scene.add(key);
  const lamp = new THREE.PointLight(C["ead4aa"], 60, 90, 1.4); // the lamp hanging over the table
  lamp.position.set(0, 26, 6);
  scene.add(lamp);
  const hitLight = new THREE.PointLight(C["ffffff"], 0, 30, 1.5);
  scene.add(hitLight);

  // ---------------------------------------------------------------- the room: wooden table, plank wall
  const tableTex = tex(32, 32, (g) => {
    g.fillStyle = C["b86f50"]; g.fillRect(0, 0, 32, 32);
    g.fillStyle = C["733e39"]; for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 1);
    g.fillStyle = C["e4a672"]; for (let x = 3; x < 32; x += 7) g.fillRect(x, ((x * 5) % 8) + 2, 5, 1);
  }, 8, 6);
  const table = new THREE.Mesh(new THREE.BoxGeometry(120, 3, 90), new THREE.MeshStandardMaterial({ map: tableTex, roughness: 0.85 }));
  table.position.set(0, -2.4, 0);
  table.receiveShadow = true;
  scene.add(table);
  const wallTex = tex(32, 32, (g) => {
    g.fillStyle = C["733e39"]; g.fillRect(0, 0, 32, 32);
    g.fillStyle = C["3e2731"]; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 1, 32);
    g.fillStyle = C["b86f50"]; for (let y = 3; y < 32; y += 7) g.fillRect((y * 5) % 8, y, 4, 1);
  }, 10, 5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 100), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 }));
  wall.position.set(0, 30, -42);
  scene.add(wall);

  // ---------------------------------------------------------------- the arena: a steel dish with a red/blue painted rim
  const dishPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const r = (i / 12) * ARENA_R;
    dishPts.push(new THREE.Vector2(r, floorY(r)));
  }
  dishPts.push(new THREE.Vector2(ARENA_R + 0.2, DISH_DEPTH + 1.2), new THREE.Vector2(ARENA_R + 1.6, DISH_DEPTH + 1.2));
  dishPts.push(new THREE.Vector2(ARENA_R + 1.8, -0.9), new THREE.Vector2(0, -0.9));
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPts, 40),
    new THREE.MeshStandardMaterial({ color: C["8b9bb4"], roughness: 0.75, metalness: 0.3, flatShading: true, side: THREE.DoubleSide }),
  );
  dish.receiveShadow = true;
  scene.add(dish);
  // Rim: red half on the left, blue half on the right (each top's corner)
  for (const [col, start] of [[C["e43b44"], Math.PI / 2], [C["0099db"], -Math.PI / 2]] as [string, number][]) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(ARENA_R + 0.9, 0.55, 6, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, emissive: new THREE.Color(col), emissiveIntensity: 0.15 }),
    );
    rim.rotation.x = -Math.PI / 2;
    rim.rotation.z = start;
    rim.position.y = DISH_DEPTH + 1.3;
    scene.add(rim);
  }
  // Two rings on the floor; they pulse with the mid saws
  const ringMats = [4.5, 10].map((rr) => {
    const mat = new THREE.MeshStandardMaterial({ color: C["5a6988"], roughness: 0.6, emissive: new THREE.Color(C["feae34"]), emissiveIntensity: 0 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.22, 4, 40), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = floorY(rr) + 0.08;
    scene.add(ring);
    return mat;
  });
  // Lamps on the rim; they chase round with the bass
  const lamps = Array.from({ length: LAMPS }, (_, i) => {
    const a = (i / LAMPS) * Math.PI * 2;
    const mat = new THREE.MeshStandardMaterial({ color: C["3a4466"], roughness: 0.5, emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0 });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 1.3), mat);
    lamp.position.set(Math.cos(a) * (ARENA_R + 0.9), DISH_DEPTH + 1.95, Math.sin(a) * (ARENA_R + 0.9));
    lamp.rotation.y = -a;
    scene.add(lamp);
    return mat;
  });

  // ---------------------------------------------------------------- the two tops
  const red = buildTop(C["e43b44"], C["a22633"], C["fee761"]);
  const blue = buildTop(C["0099db"], C["124e89"], C["2ce8f5"]);
  for (const t of [red, blue]) {
    t.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; } });
    scene.add(t.group);
  }

  // Blue's shield: a steel ring with a cyan edge, around the waist
  const shieldMat = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], roughness: 0.3, metalness: 0.6, emissive: new THREE.Color(C["2ce8f5"]), emissiveIntensity: 0.5, flatShading: true });
  const shield = new THREE.Mesh(new THREE.TorusGeometry(TOP_R + 1.1, 0.5, 5, 18), shieldMat);
  shield.rotation.x = Math.PI / 2;
  shield.position.y = 4.4;
  shield.visible = false;
  blue.group.add(shield);

  const blockTex = tex(16, 16, (g) => {
    g.fillStyle = C["e4a672"]; g.fillRect(0, 0, 16, 16);
    g.fillStyle = C["b86f50"]; g.fillRect(0, 0, 16, 2); g.fillRect(0, 14, 16, 2); g.fillRect(0, 0, 2, 16); g.fillRect(14, 0, 2, 16);
  });
  const blocks = [0, 1].map(() => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.8 }));
    b.castShadow = true;
    b.visible = false;
    scene.add(b);
    return b;
  });

  // ---------------------------------------------------------------- particles: sparks, flames, shards, scrape marks
  const sparkMats = Array.from({ length: 120 }, () => new THREE.MeshBasicMaterial({ color: C["fee761"] }));
  const sparks = sparkMats.map((m) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), m);
    s.visible = false;
    scene.add(s);
    return s;
  });

  return { renderer, scene, camera, red, blue, sparks, sparkMats, hitLight, lamps, ringMats, shield, shieldMat, blocks };
}
