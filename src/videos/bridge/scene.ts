import * as THREE from "three";
import { C } from "../../lib/palette";

// A red suspension bridge over a river gorge at sunset. x runs along the span (towers at x = +-40), y is up (deck at
// 0, river at -30), z runs across. The deck is 30 segments, each hung from the two main cables by a hanger at each
// edge; it sways (first mode) and twists (the two halves opposite ways) as the sim says. Hangers snap; then the
// middle breaks and one piece falls on every beat; the end pieces and the cables go at the splash.
const SPAN = 80, N = 30, SEG = SPAN / N, HALF_W = 3.6, RIVER_Y = -30, TOWER_TOP = 30;
const segX = (i: number) => -SPAN / 2 + (i + 0.5) * SEG;
const cableY = (x: number) => 3 + (TOWER_TOP - 3) * (x / (SPAN / 2)) ** 2;
const SPB = 0.4; // seconds a beat (150 BPM)
const G = 172; // units/s^2: a piece reaches the river in 1.5 beats

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o });
const glow = (color: string, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.5 });
function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  return b;
}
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

export type Pose = {
  b: number; sway: number; twist: number; wind: number; kick: number; hat: number; hum: number; shudder: number;
  snapAt: number[]; dropAt: number[]; rings: number[][];
  cam: { x: number; y: number; d: number; el: number; az: number; roll: number };
};
export type BridgeScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  deck: THREE.Group[]; hangers: THREE.Mesh[]; sparks: THREE.Mesh[]; cables: THREE.Mesh[][]; cableMat: THREE.MeshStandardMaterial;
  lamps: THREE.MeshStandardMaterial; lampLights: THREE.PointLight[]; streaks: THREE.Mesh[]; streakMat: THREE.MeshBasicMaterial;
  clouds: THREE.Mesh[]; splash: THREE.Mesh[]; rings: THREE.Mesh[]; ringMat: THREE.MeshBasicMaterial[]; waterTex: THREE.CanvasTexture;
};

export function buildScene(width: number, height: number): BridgeScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C["c28569"], 160, 520);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 1200);
  camera.setViewOffset(width, height, 0, 40, width, height); // the bridge sits between the HUD and the monitor

  scene.add(new THREE.HemisphereLight(C["ead4aa"], C["3e2731"], 1.1));
  const sun = new THREE.DirectionalLight(C["ffffff"], 1.6);
  sun.position.set(-60, 50, 90);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(C["f77622"], 1.0); // the low sun behind
  rim.position.set(40, 15, -120);
  scene.add(rim);

  // ---------------------------------------------------------------- sky: a sunset gradient, the sun, far peaks
  const skyTex = canvasTex(4, 64, (g) => {
    const stops: [number, string][] = [[0, C["262b44"]], [0.35, C["68386c"]], [0.55, C["b55088"]], [0.72, C["f77622"]], [0.86, C["feae34"]], [1, C["fee761"]]];
    for (let y = 0; y < 64; y++) {
      const t = y / 63;
      let k = 0;
      while (k < stops.length - 2 && stops[k + 1][0] <= t) k++;
      g.fillStyle = t - stops[k][0] < (stops[k + 1][0] - stops[k][0]) / 2 ? stops[k][1] : stops[k + 1][1];
      g.fillRect(0, y, 4, 1);
    }
  });
  skyTex.wrapT = THREE.ClampToEdgeWrapping;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2 + 0.25),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
  sky.geometry.attributes.uv.array.forEach((_, i, a) => { if (i % 2 === 1) (a as Float32Array)[i] = 1 - (a as Float32Array)[i]; });
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(38, 20), new THREE.MeshBasicMaterial({ color: C["fee761"], fog: false }));
  sunDisc.position.set(120, 60, -800);
  scene.add(sunDisc);
  for (let k = 0; k < 12; k++) {
    const h = 90 + 120 * hash(k + 1);
    const m = new THREE.Mesh(new THREE.ConeGeometry(70 + 60 * hash(k + 2), h, 5), mat(k % 2 ? C["3e2731"] : C["68386c"], { fog: false }));
    m.position.set(-700 + k * 130 + 40 * hash(k + 3), RIVER_Y + h / 2 - 20, -600 - 80 * hash(k + 4));
    scene.add(m);
  }
  // clouds: flat slabs blown along by the wind
  const cloudMat = [mat(C["e8b796"], { fog: false }), mat(C["c28569"], { fog: false })];
  const clouds: THREE.Mesh[] = [];
  for (let k = 0; k < 14; k++) {
    const m = box(60 + 80 * hash(k + 20), 6 + 6 * hash(k + 21), 30, cloudMat[k % 2]);
    m.userData = { x0: -500 + 1000 * hash(k + 22), y: 110 + 90 * hash(k + 23), z: -350 - 250 * hash(k + 24) };
    clouds.push(m);
    scene.add(m);
  }

  // ---------------------------------------------------------------- the gorge: two cliffs, the river, trees
  const strata = canvasTex(16, 32, (g) => {
    const cs = [C["733e39"], C["733e39"], C["3e2731"], C["b86f50"]];
    for (let y = 0; y < 32; y += 8) { g.fillStyle = cs[(y / 8) % 4]; g.fillRect(0, y, 16, 8); }
    for (let k = 0; k < 20; k++) { g.fillStyle = C["3e2731"]; g.fillRect(Math.floor(hash(k + 60) * 16), Math.floor(hash(k + 61) * 32), 2, 1); }
  }, 3, 1);
  const rockMat = mat(C["ffffff"], { map: strata });
  const grass = mat(C["265c42"]), grass2 = mat(C["3e8948"]);
  for (const s of [-1, 1]) {
    // the cliffs run back from just in front of the bridge; in front of it the gorge opens out (where the camera is)
    scene.add(box(240, 28, 520, rockMat, s * (44 + 120), (RIVER_Y - 2) / 2, -240));
    scene.add(box(240, 1.2, 520, grass, s * (44 + 120), -2.4, -240));
    // the valley floor in front, low by the river
    scene.add(box(300, 4, 400, grass, s * (60 + 150), RIVER_Y - 1, 220));
    // a ragged cliff edge facing the river
    for (let k = 0; k < 18; k++) {
      const z = 8 - k * 26;
      scene.add(box(6 + 6 * hash(k + 30 + s), 28, 22, rockMat, s * (44 + 2 * hash(k + 32 + s)), (RIVER_Y - 2) / 2 - 2 * hash(k + 31), z));
    }
    // pines on top
    for (let k = 0; k < 40; k++) {
      const x = s * (52 + 70 * hash(k + 70 + s * 3)), z = 6 - 380 * hash(k + 71 + s * 5);
      if (Math.abs(z) < 12 && Math.abs(x) < 75) continue; // keep the road clear
      const h = 4 + 5 * hash(k + 72);
      const t = new THREE.Mesh(new THREE.ConeGeometry(1.8 + hash(k + 73), h, 5), k % 3 ? grass : grass2);
      t.position.set(x, -1.8 + h / 2, z);
      scene.add(t);
    }
    // the road on the approach and the anchorage block
    scene.add(box(60, 0.5, HALF_W * 2, mat(C["3a4466"]), s * 70, -1.6, 0));
    scene.add(box(6, 6, 12, mat(C["8b9bb4"]), s * 64, -1, 0));
  }
  const waterTex = canvasTex(64, 64, (g) => {
    g.fillStyle = C["0099db"]; g.fillRect(0, 0, 64, 64);
    for (let k = 0; k < 60; k++) { g.fillStyle = hash(k + 90) > 0.6 ? C["fee761"] : C["2ce8f5"]; g.fillRect(Math.floor(hash(k + 91) * 64), Math.floor(hash(k + 92) * 64), 3 + Math.floor(hash(k + 93) * 6), 1); }
  }, 30, 54);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(500, 900), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.4, emissive: new THREE.Color(C["124e89"]), emissiveIntensity: 0.3 }));
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, RIVER_Y, -100);
  scene.add(river);

  // ---------------------------------------------------------------- the towers: two red legs, cross beams, lamps
  const steel = mat(C["e43b44"]), steelDark = mat(C["a22633"]);
  const lamps = glow(C["ff0044"], 0.4);
  const lampLights: THREE.PointLight[] = [];
  for (const s of [-1, 1]) {
    const x = s * (SPAN / 2);
    for (const z of [-HALF_W - 0.6, HALF_W + 0.6]) scene.add(box(2.2, TOWER_TOP - RIVER_Y + 2, 2.2, steel, x, (TOWER_TOP + RIVER_Y) / 2 + 1, z));
    for (const y of [-3.5, 12, 24, TOWER_TOP + 1]) scene.add(box(1.8, 1.6, HALF_W * 2 + 3.4, steelDark, x, y, 0));
    scene.add(box(5, 4, HALF_W * 2 + 6, mat(C["8b9bb4"]), x, RIVER_Y + 1, 0)); // the pier in the river
    for (const z of [-HALF_W - 0.6, HALF_W + 0.6]) scene.add(box(1, 1, 1, lamps, x, TOWER_TOP + 2.5, z));
    const l = new THREE.PointLight(C["ff0044"], 0, 50, 1.5);
    l.position.set(x, TOWER_TOP + 4, HALF_W + 3);
    scene.add(l);
    lampLights.push(l);
  }

  // ---------------------------------------------------------------- the main cables: 2 x (anchor span + main span + anchor span)
  const cableMat = glow(C["3a4466"], 0);
  const cables: THREE.Mesh[][] = [];
  for (const z of [-HALF_W, HALF_W]) {
    const list: THREE.Mesh[] = [];
    for (let k = 0; k < 48; k++) { const m = box(1, 0.55, 0.55, cableMat); m.userData = { z }; list.push(m); scene.add(m); }
    cables.push(list);
  }

  // ---------------------------------------------------------------- the deck: 30 segments, road on top, red girders at the edges
  const road = mat(C["3a4466"]), line = glow(C["fee761"], 0.3), under = mat(C["262b44"]);
  const deck: THREE.Group[] = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group();
    g.add(box(SEG - 0.08, 0.5, HALF_W * 2, road, 0, 0, 0));
    g.add(box(SEG - 0.08, 0.6, HALF_W * 2 - 1, under, 0, -0.55, 0));
    if (i % 2 === 0) g.add(box(SEG * 0.5, 0.06, 0.3, line, 0, 0.28, 0));
    for (const z of [-HALF_W, HALF_W]) {
      g.add(box(SEG - 0.08, 1.4, 0.4, steel, 0, 0.3, z));
      g.add(box(0.3, 1.4, 0.45, steelDark, 0, 0.3, z));
    }
    scene.add(g);
    deck.push(g);
  }
  const hangerMat = mat(C["c0cbdc"]);
  const hangers: THREE.Mesh[] = [];
  for (let h = 0; h < N * 2; h++) { const m = box(0.22, 1, 0.22, hangerMat); hangers.push(m); scene.add(m); }
  const sparkMat = glow(C["fee761"], 1.5);
  const sparks: THREE.Mesh[] = [];
  for (let k = 0; k < 24; k++) { const m = box(0.5, 0.5, 0.5, sparkMat); m.visible = false; sparks.push(m); scene.add(m); }

  // ---------------------------------------------------------------- wind streaks, splashes, ripple rings
  const streakMat = new THREE.MeshBasicMaterial({ color: C["ffffff"], transparent: true, opacity: 0.8 });
  const streaks: THREE.Mesh[] = [];
  for (let k = 0; k < 40; k++) { const m = box(1, 0.18, 0.18, streakMat); streaks.push(m); scene.add(m); }
  const splashMat = [glow(C["ffffff"], 0.5), glow(C["c0cbdc"], 0.4)];
  const splash: THREE.Mesh[] = [];
  for (let k = 0; k < 120; k++) { const m = box(1, 1, 1, splashMat[k % 2]); m.visible = false; splash.push(m); scene.add(m); }
  const rings: THREE.Mesh[] = [], ringMat: THREE.MeshBasicMaterial[] = [];
  for (let k = 0; k < 6; k++) {
    const mm = new THREE.MeshBasicMaterial({ color: C["ffffff"], transparent: true, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), mm);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    rings.push(m);
    ringMat.push(mm);
    scene.add(m);
  }
  return { renderer, scene, camera, deck, hangers, sparks, cables, cableMat, lamps, lampLights, streaks, streakMat, clouds, splash, rings, ringMat, waterTex };
}

// where a point on the deck is (before it falls): sway up and down over the span, minus the sag from lost hangers,
// twisted about the deck's own axis
function deckAt(p: Pose, x: number, sag: number) {
  const u = (x + SPAN / 2) / SPAN;
  const v = p.sway * Math.sin(Math.PI * u) - sag * Math.sin(Math.PI * u) + 0.12 * p.shudder * Math.sin(x * 3 + p.b * 40);
  const th = p.twist * Math.sin(2 * Math.PI * u);
  return { v, th };
}

export function applyPose(S: BridgeScene, p: Pose) {
  const c = p.cam;
  const target = new THREE.Vector3(c.x, c.y, 0);
  const dir = new THREE.Vector3(Math.sin(c.az) * Math.cos(c.el), Math.sin(c.el), Math.cos(c.az) * Math.cos(c.el));
  const shake = 0.5 * p.shudder + (p.b >= 80 && p.b < 82 ? 1.2 * Math.exp(-3 * (p.b - 80)) : 0);
  S.camera.position.copy(target).addScaledVector(dir, c.d).add(new THREE.Vector3(shake * Math.sin(p.b * 37), shake * Math.cos(p.b * 29), 0));
  S.camera.lookAt(target);
  S.camera.rotateZ(c.roll);
  S.camera.updateProjectionMatrix();

  const b = p.b;
  const snapped = p.snapAt.filter((s) => s <= b).length;
  const sag = 2.2 * (snapped / (N * 2));
  const cablesDown = b >= 78.5 ? Math.min(1, (b - 78.5) / 1.5) : 0; // the cables go with the end pieces

  // the deck: segments in place, or falling (h = h0 - g t^2 / 2), tumbling; under the water once they land
  const placed: { y: number; th: number; down: boolean }[] = [];
  S.deck.forEach((g, i) => {
    const x = segX(i);
    const { v, th } = deckAt(p, x, sag);
    const tDrop = b - p.dropAt[i];
    // the ends hang from the towers after the break, drooping more each bar
    const end = i < 8 || i > 21;
    const droop = end && b >= 64 ? (0.06 + 0.08 * Math.min(4, (b - 64) / 4)) * (i < 8 ? 8 - i : i - 21) : 0;
    if (tDrop < 0) {
      g.visible = true;
      const tilt = Math.atan((Math.PI / SPAN) * (p.sway - sag) * Math.cos((Math.PI * (x + SPAN / 2)) / SPAN));
      g.position.set(x, v - droop * 1.6, 0);
      g.rotation.set(th, 0, tilt + (i < 8 ? -droop * 0.25 : end ? droop * 0.25 : 0));
      placed.push({ y: v - droop * 1.6, th, down: false });
    } else {
      // falling, then lying wrecked in the river (half under, tilted), drifting a little downstream
      const tf = Math.min(tDrop, 1.5);
      const ts = tf * SPB;
      const landed = tDrop >= 1.5;
      const y = landed ? RIVER_Y + 0.2 - 0.8 * hash(i + 7) : v - 0.5 * G * ts * ts;
      g.visible = true;
      const drift = landed ? 0.6 * (tDrop - 1.5) : 0;
      g.position.set(x + (x > 0 ? 1 : -1) * 2 * tf, y, 1.5 * tf * (hash(i) - 0.5) + drift);
      g.rotation.set(landed ? 0.5 * (hash(i + 8) - 0.5) : th + tf * (1.2 + hash(i + 5)), 0.4 * (hash(i + 9) - 0.5) * (landed ? 1 : tf), landed ? 0.5 * (hash(i + 6) - 0.5) : tf * (hash(i + 6) - 0.5) * 2.5);
      placed.push({ y, th, down: true });
    }
  });

  // hangers: from the cable down to the deck edge; a snapped one whips up and hangs short; sparks fly at the snap
  S.sparks.forEach((m) => (m.visible = false));
  let sp = 0;
  S.hangers.forEach((m, h) => {
    const i = h >> 1, z = h & 1 ? HALF_W : -HALF_W;
    const x = segX(i);
    const top = new THREE.Vector3(x, cableY(x) - cablesDown * (cableY(x) - RIVER_Y + 1), z);
    const d = placed[i];
    const bottom = new THREE.Vector3(x, d.y + z * Math.sin(d.th) + 0.6, z * Math.cos(d.th));
    const ts = b - p.snapAt[h];
    let end = bottom;
    if (ts >= 0 || d.down || cablesDown > 0) {
      const a = Math.max(0, ts);
      const len = 3 + 1.5 * Math.exp(-4 * a) * Math.sin(a * 14);
      end = top.clone().add(new THREE.Vector3(0.8 * Math.sin(a * 5 + h), -len, 0.5 * Math.cos(a * 4 + h)));
      if (ts >= 0 && ts < 0.5 && sp < S.sparks.length - 2) for (let k = 0; k < 3; k++) {
        const s = S.sparks[sp++];
        s.visible = true;
        s.position.set(x + (k - 1) * 3 * ts, bottom.y + 6 * ts - 18 * ts * ts + k, z + (z > 0 ? 1 : -1) * 4 * ts);
        s.scale.setScalar(2.2 * (1 - 1.6 * ts));
      }
    }
    const mid = top.clone().add(end).multiplyScalar(0.5);
    const len = top.distanceTo(end);
    m.position.copy(mid);
    m.scale.set(1, Math.max(0.01, len), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(end).normalize());
    m.visible = len > 0.05;
  });

  // main cables: anchor -> tower top -> parabola -> tower top -> anchor; they hum on the 16ths (the acid bass) and
  // fall into the river with the splash
  S.cableMat.emissive.copy(new THREE.Color(C["f77622"]));
  S.cableMat.emissiveIntensity = cablesDown > 0 ? 0 : 0.35 * p.hum * p.wind;
  const pts = (k: number): THREE.Vector3 => {
    const t = k / 47;
    let x: number, y: number;
    if (t < 0.12) { x = -62 + (t / 0.12) * 22; y = -1 + (t / 0.12) * (TOWER_TOP + 1); }
    else if (t > 0.88) { x = 40 + ((t - 0.88) / 0.12) * 22; y = TOWER_TOP - ((t - 0.88) / 0.12) * (TOWER_TOP + 1); }
    else { x = -40 + ((t - 0.12) / 0.76) * 80; y = cableY(x); }
    const fall = Math.abs(x) < 40 ? cablesDown * (y - RIVER_Y + 1) * (1 - (Math.abs(x) / 40) ** 4) : 0;
    const buzz = 0.15 * p.hum * p.wind * Math.sin(k * 2.1 + b * 30) * (Math.abs(x) < 40 ? 1 : 0);
    return new THREE.Vector3(x, y - fall + buzz, 0);
  };
  S.cables.forEach((list) => list.forEach((m, k) => {
    if (k === 47) { m.visible = false; return; }
    const a = pts(k), e = pts(k + 1);
    a.z = e.z = m.userData.z;
    m.visible = true;
    m.position.copy(a).add(e).multiplyScalar(0.5);
    m.scale.set(a.distanceTo(e) + 0.3, 1, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), e.clone().sub(a).normalize());
  }));

  // tower lamps: the off-beat hats
  S.lamps.emissiveIntensity = 0.4 + 3 * p.hat;
  S.lampLights.forEach((l) => (l.intensity = 600 * p.hat));

  // wind: streaks blowing across the gorge, more and faster with the wind, a burst on every gust (kick)
  const n = Math.round(10 + 30 * p.wind);
  S.streakMat.opacity = 0.35 + 0.5 * p.kick * (b < 80 ? 1 : 0);
  S.streaks.forEach((m, k) => {
    m.visible = k < n && b < 80;
    const speed = 60 + 140 * p.wind;
    const x = ((hash(k + 1) * 260 + b * SPB * speed) % 260) - 130;
    m.position.set(x, -8 + 40 * hash(k + 2), -30 + 50 * hash(k + 3));
    m.scale.set(3 + 10 * p.wind * (1 + p.kick), 1, 1);
  });
  S.clouds.forEach((m, k) => {
    const u = m.userData as { x0: number; y: number; z: number };
    const x = ((u.x0 + 500 + b * (6 + 2 * k % 5)) % 1000) - 500;
    m.position.set(x, u.y, u.z);
  });
  S.waterTex.offset.set(b * 0.01, b * 0.05);

  // splashes: a white column where each piece hits the river (1.5 beats after it is let go), for a beat
  S.splash.forEach((m) => (m.visible = false));
  let si = 0;
  p.dropAt.forEach((d, i) => {
    const ts = b - d - 1.5;
    if (ts < 0 || ts > 1.2 || si > S.splash.length - 8) return;
    const x = segX(i) + (segX(i) > 0 ? 3 : -3);
    for (let k = 0; k < 8; k++) {
      const m = S.splash[si++];
      const a = (k / 8) * Math.PI * 2;
      const up = 14 * ts - 18 * ts * ts;
      m.visible = up > -0.5;
      m.position.set(x + Math.cos(a) * (1 + 5 * ts), RIVER_Y + Math.max(0, up) * (0.6 + 0.6 * hash(k + i)), Math.sin(a) * (1 + 5 * ts));
      m.scale.setScalar(1.6 * (1 - 0.6 * ts));
    }
  });
  // ripple rings on the river after the splash: one on every kick, spreading and fading
  S.rings.forEach((m) => (m.visible = false));
  p.rings.slice(-6).forEach(([k, a], i) => {
    const m = S.rings[i];
    m.visible = true;
    const r = (k === 80 ? 8 : 4) + 40 * a;
    m.scale.set(r, r, 1);
    m.position.set(0, RIVER_Y + 0.2, 0);
    S.ringMat[i].opacity = 0.9 * (1 - a);
  });
}
