import * as THREE from "three";
import { C, PALETTE } from "../../lib/palette";

// World units: the lock body is 23 wide. x right, y up, z toward the camera. The wheel stack stands on the right of
// the body; the shackle's long leg runs down through the four wheels, its short leg drops into the body on the left.
// Cutaway: everything in front of z = 0 (the wheels' axis plane) is removed; the shackle and its lugs stay whole.
export const WHEEL_X = 5.5;
export const WHEEL_R = 4.2, SLEEVE_R = 2.0, BORE_R = 1.15, LEG_R = 1.0;
export const WHEEL_H = 3.6, WHEEL_GAP = 1.0;
export const wheelY = (i: number) => 5.2 - i * (WHEEL_H + WHEEL_GAP); // centre of wheel i (0 = top)
export const BODY = { x0: -12, x1: 11, y0: -13.4, y1: 8.6, z0: -4.5, z1: 3.4 };
export const SHORT_X = -6.5, ARC_Y = 15, ARC_R = (WHEEL_X - SHORT_X) / 2, ARC_CX = (WHEEL_X + SHORT_X) / 2;
export const LIFT_OPEN = WHEEL_H + WHEEL_GAP; // the body drops this far relative to the shackle when it opens
export const LUG = { w: 0.8, h: 1.0 }; // lug sticks out of the leg towards -x, just under its wheel
export const LUG_GAP = 0.5; // at rest a lug hangs this far under its wheel; a tug of ~0.42 (timeline tugContact) hits the sleeve
export const WINDOW = { half: 1.25, z: WHEEL_R + 0.45 }; // the code window in the front plate
export const NOTCH_HALF = (24 * Math.PI) / 180;
const SEG = 18; // the sleeve's back half in 10-degree slices, so its notch can open a gap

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

export type Wheel = {
  group: THREE.Group; // turns about y with the digit
  full: THREE.Mesh; // the whole wheel with its digits (no cutaway)
  half: THREE.Group; // back half of the wheel + sleeve, for the cutaway
  slices: THREE.Mesh[]; // sleeve slices (back half); a slice in the notch is hidden
  cutL: THREE.Mesh; cutR: THREE.Mesh; slotL: THREE.Mesh; slotR: THREE.Mesh; // cut-face strips of the sleeve, left and right of the bore
};
export type ComboScene = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  lock: THREE.Group; // body + wheels; drops and swings when the lock opens
  bodyFull: THREE.Group; bodyCut: THREE.Group;
  wheels: Wheel[];
  shackle: THREE.Group; lugs: THREE.Mesh[]; lugMats: THREE.MeshStandardMaterial[];
  lid: THREE.Group; glow: THREE.Mesh; gold: THREE.PointLight; coins: THREE.Mesh[];
};

export function buildScene(width: number, height: number): ComboScene {
  const renderer = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C["181425"]);
  const camera = new THREE.PerspectiveCamera(30, width / height, 1, 500);

  scene.add(new THREE.HemisphereLight(C["c0cbdc"], C["262b44"], 0.9));
  const sun = new THREE.DirectionalLight(C["ead4aa"], 1.6);
  sun.position.set(-20, 40, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
  scene.add(sun);
  const lamp = new THREE.PointLight(C["ead4aa"], 60, 90, 1.5);
  lamp.position.set(-6, 30, 26);
  scene.add(lamp);

  // ---------------------------------------------------------------- the chest behind: plank front, iron bands, a lid
  const wood = tex(32, 32, (g) => {
    g.fillStyle = hex(4); g.fillRect(0, 0, 32, 32);
    g.fillStyle = hex(5); for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 1);
    g.fillStyle = hex(31); for (let x = 3; x < 32; x += 7) g.fillRect(x, (x * 5) % 8, 1, 3);
  }, 5, 5);
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: C["3a4466"], roughness: 0.6, metalness: 0.3 });
  const CHEST_TOP = 24, CHEST_Z = -8, CHEST_D = 34;
  const front = new THREE.Mesh(new THREE.BoxGeometry(80, 80, 1), woodMat);
  front.position.set(0, CHEST_TOP - 40, CHEST_Z - 0.5);
  front.receiveShadow = true;
  scene.add(front);
  for (const bx of [-24, 24]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(3, 80, 0.6), ironMat);
    band.position.set(bx, CHEST_TOP - 40, CHEST_Z + 0.3);
    band.receiveShadow = true;
    scene.add(band);
  }
  const rim = new THREE.Mesh(new THREE.BoxGeometry(80, 1.6, 0.6), ironMat);
  rim.position.set(0, CHEST_TOP - 1, CHEST_Z + 0.3);
  scene.add(rim);
  // the inside: dark, with a gold heap that glows when the lid opens
  const inside = new THREE.Mesh(new THREE.BoxGeometry(76, 1, CHEST_D - 2), new THREE.MeshStandardMaterial({ color: C["3e2731"], roughness: 1 }));
  inside.position.set(0, CHEST_TOP - 3, CHEST_Z - CHEST_D / 2);
  scene.add(inside);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(70, 1, CHEST_D - 6), new THREE.MeshStandardMaterial({ color: C["feae34"], emissive: new THREE.Color(C["fee761"]), emissiveIntensity: 0, roughness: 0.4 }));
  glow.position.set(0, CHEST_TOP - 1.5, CHEST_Z - CHEST_D / 2);
  scene.add(glow);
  const gold = new THREE.PointLight(C["fee761"], 0, 120, 1.2);
  gold.position.set(0, CHEST_TOP + 4, CHEST_Z - 10);
  scene.add(gold);
  // the lid: hinged at the back edge
  const lid = new THREE.Group();
  lid.position.set(0, CHEST_TOP, CHEST_Z - CHEST_D);
  scene.add(lid);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(80, 6, CHEST_D + 1), woodMat);
  lidBox.position.set(0, 3, CHEST_D / 2);
  lidBox.castShadow = lidBox.receiveShadow = true;
  lid.add(lidBox);
  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(80, 1.6, 0.6), ironMat);
  lidRim.position.set(0, 0.8, CHEST_D + 1);
  lid.add(lidRim);
  // the staple the shackle hangs from (on the chest front, just under the lid)
  const staple = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(ARC_CX, ARC_Y + ARC_R - 2.6, CHEST_Z), new THREE.Vector3(ARC_CX, ARC_Y + ARC_R - 2.6, 1.6),
    new THREE.Vector3(ARC_CX, ARC_Y + ARC_R + 2.2, 1.6), new THREE.Vector3(ARC_CX, ARC_Y + ARC_R + 2.2, CHEST_Z),
  ], false, "catmullrom", 0.05), 24, 0.55, 6, false), ironMat);
  staple.castShadow = true;
  scene.add(staple);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(7, 9, 0.6), ironMat);
  plate.position.set(ARC_CX, ARC_Y + ARC_R, CHEST_Z + 0.3);
  scene.add(plate);

  const coins: THREE.Mesh[] = [];
  const coinMat = new THREE.MeshStandardMaterial({ color: C["feae34"], emissive: new THREE.Color(C["f77622"]), emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.4 });
  const coinGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.35, 10);
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(coinGeo, coinMat); c.visible = false; scene.add(c); coins.push(c); }

  // ---------------------------------------------------------------- the shackle (light steel) with its four lugs
  const steelLight = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], roughness: 0.35, metalness: 0.4 });
  const shackle = new THREE.Group();
  scene.add(shackle);
  const legBottom = wheelY(3) - WHEEL_H / 2 - 1.4;
  const pts: THREE.Vector3[] = [new THREE.Vector3(WHEEL_X, legBottom, 0), new THREE.Vector3(WHEEL_X, ARC_Y, 0)];
  for (let k = 1; k <= 16; k++) { const a = (Math.PI * k) / 16; pts.push(new THREE.Vector3(ARC_CX + ARC_R * Math.cos(a), ARC_Y + ARC_R * Math.sin(a), 0)); }
  pts.push(new THREE.Vector3(SHORT_X, BODY.y1 - 2.4, 0));
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let k = 0; k < pts.length - 1; k++) path.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 160, LEG_R, 10, false), steelLight);
  tube.castShadow = true;
  shackle.add(tube);
  const lugs: THREE.Mesh[] = [], lugMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.MeshStandardMaterial({ color: C["feae34"], emissive: new THREE.Color(C["63c74d"]), emissiveIntensity: 0, roughness: 0.35, metalness: 0.3 });
    const lug = new THREE.Mesh(new THREE.BoxGeometry(LUG.w + LEG_R * 0.6, LUG.h, 1.2), m);
    lug.position.set(WHEEL_X - LEG_R * 0.7 - LUG.w / 2, wheelY(i) - WHEEL_H / 2 - LUG.h / 2 - LUG_GAP, 0);
    lug.castShadow = true;
    shackle.add(lug);
    lugs.push(lug); lugMats.push(m);
  }

  // ---------------------------------------------------------------- the lock: brass body and the wheel stack
  const lock = new THREE.Group();
  scene.add(lock);
  const brass = new THREE.MeshStandardMaterial({ color: C["e4a672"], roughness: 0.55, metalness: 0.25 });
  const brassCut = new THREE.MeshStandardMaterial({ color: C["fee761"], roughness: 0.6, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: C["262b44"], roughness: 0.9 });
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    b.castShadow = b.receiveShadow = true;
    return b;
  };
  const stackTop = wheelY(0) + WHEEL_H / 2 + 0.4, stackBot = wheelY(3) - WHEEL_H / 2 - 1.8;
  const bodyParts = (z1: number) => {
    const g = new THREE.Group();
    g.add(box(BODY.x0, 1.0, BODY.y0, BODY.y1, BODY.z0, z1, brass)); // the solid left block
    g.add(box(1.0, BODY.x1, stackTop, BODY.y1, BODY.z0, z1, brass)); // over the stack
    g.add(box(1.0, BODY.x1, BODY.y0, stackBot, BODY.z0, z1, brass)); // under it
    g.add(box(10.2, BODY.x1, stackBot, stackTop, BODY.z0, z1, brass)); // the right wall
    g.add(box(1.0, 10.2, stackBot, stackTop, BODY.z0, -WHEEL_R + 0.2, dark)); // the back of the wheel bay
    return g;
  };
  const bodyFull = bodyParts(BODY.z1);
  // the front plate over the wheels, with a window that shows one digit per wheel
  const PZ0 = WHEEL_R - 0.05, PZ1 = WINDOW.z;
  bodyFull.add(box(1.0, WHEEL_X - WINDOW.half, stackBot, stackTop, BODY.z1, PZ1, brass));
  bodyFull.add(box(WHEEL_X + WINDOW.half, BODY.x1, stackBot, stackTop, BODY.z1, PZ1, brass));
  for (let i = 0; i <= 4; i++) { // bars between the digits
    const y0 = i === 0 ? stackTop : wheelY(i - 1) - WHEEL_H / 2 + 0.25, y1 = i === 4 ? stackBot : wheelY(i) + WHEEL_H / 2 - 0.25;
    bodyFull.add(box(WHEEL_X - WINDOW.half, WHEEL_X + WINDOW.half, Math.min(y0, y1), Math.max(y0, y1), PZ0, PZ1, brass));
  }
  lock.add(bodyFull);
  // the short leg's hole, seen on top
  const hole = new THREE.Mesh(new THREE.CircleGeometry(LEG_R * 1.1, 12), dark);
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(SHORT_X, BODY.y1 + 0.02, 0);
  bodyFull.add(hole);
  const bodyCut = bodyParts(0);
  // cut faces of the body (light brass), with the bores for both legs as dark slots
  const faceAt = (x0: number, x1: number, y0: number, y1: number, m: THREE.Material, z = 0.005) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m);
    p.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    p.receiveShadow = true;
    return p;
  };
  bodyCut.add(faceAt(BODY.x0, 1.0, BODY.y0, BODY.y1, brassCut));
  bodyCut.add(faceAt(1.0, BODY.x1, stackTop, BODY.y1, brassCut));
  bodyCut.add(faceAt(1.0, BODY.x1, BODY.y0, stackBot, brassCut));
  bodyCut.add(faceAt(10.2, BODY.x1, stackBot, stackTop, brassCut));
  bodyCut.add(faceAt(SHORT_X - LEG_R * 1.15, SHORT_X + LEG_R * 1.15, BODY.y1 - 3.0, BODY.y1, dark, 0.01));
  bodyCut.add(faceAt(WHEEL_X - LEG_R * 1.15, WHEEL_X + LEG_R * 1.15, stackTop - 0.4, BODY.y1, dark, 0.01));
  bodyCut.add(faceAt(WHEEL_X - LEG_R * 1.15, WHEEL_X + LEG_R * 1.15, BODY.y0 + 1.2, stackBot, dark, 0.01));
  // the spring under the long leg (pushes the shackle up when it opens)
  bodyCut.visible = false;
  lock.add(bodyCut);

  // wheels: dark rims with white digits; sleeve inside (dark steel) with one notch
  const digitTex = tex(320, 40, (g) => {
    g.fillStyle = hex(25); g.fillRect(0, 0, 320, 40);
    g.fillStyle = hex(24); g.fillRect(0, 0, 320, 3); g.fillRect(0, 37, 320, 3);
    g.fillStyle = hex(19);
    g.font = '28px "Press Start 2P"';
    g.textBaseline = "middle";
    g.textAlign = "center";
    for (let k = 0; k < 10; k++) for (const off of [0, 320]) g.fillText(String(k), k * 32 + off, 22);
  });
  const rimMat = new THREE.MeshStandardMaterial({ map: digitTex, roughness: 0.6 });
  const rimPlain = new THREE.MeshStandardMaterial({ color: C["262b44"], roughness: 0.6 });
  const rimCut = new THREE.MeshStandardMaterial({ color: C["262b44"], roughness: 0.6, side: THREE.DoubleSide });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: C["3a4466"], roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const sleeveCut = new THREE.MeshStandardMaterial({ color: C["c0cbdc"], roughness: 0.5, metalness: 0.2 });
  const slotMat = new THREE.MeshBasicMaterial({ color: C["181425"] });
  const wheels: Wheel[] = [];
  for (let i = 0; i < 4; i++) {
    const group = new THREE.Group();
    group.position.set(WHEEL_X, wheelY(i), 0);
    lock.add(group);
    // u = 0 (texture x = 0, digit 0) sits at theta = 0, i.e. facing +z: rotation.y = -digit * 36 degrees shows `digit`
    const full = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_H, 40, 1, false), [rimMat, rimPlain, rimPlain]);
    full.castShadow = full.receiveShadow = true;
    group.add(full);
    const half = new THREE.Group();
    group.add(half);
    // back half, as seen in the cutaway (theta pi/2 .. 3pi/2 = from +x round the back to -x); rotates with the wheel,
    // so only its own back half is drawn: the half group counter-rotates (set per frame)
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_H, 20, 1, true, Math.PI / 2, Math.PI), rimPlain);
    half.add(outer);
    for (const y of [WHEEL_H / 2, -WHEEL_H / 2]) {
      const cap = new THREE.Mesh(new THREE.RingGeometry(SLEEVE_R, WHEEL_R, 20, 1, 0, Math.PI), rimCut);
      cap.rotation.x = -Math.PI / 2;
      cap.position.y = y;
      half.add(cap);
    }
    // the sleeve's inner wall (the bore) in slices, so the notch shows as a gap
    const slices: THREE.Mesh[] = [];
    for (let s = 0; s < SEG; s++) {
      const th = Math.PI / 2 + (s * Math.PI) / SEG;
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(BORE_R, BORE_R, WHEEL_H, 2, 1, true, th, Math.PI / SEG), sleeveMat);
      half.add(sl);
      slices.push(sl);
      const top = new THREE.Mesh(new THREE.RingGeometry(BORE_R, SLEEVE_R, 2, 1, 0, Math.PI / SEG), sleeveMat);
      top.rotation.x = -Math.PI / 2;
      top.rotation.z = th - Math.PI / 2; // ring angle phi from +x; world angle theta from +z: phi = theta - pi/2
      top.position.y = WHEEL_H / 2 + 0.01;
      sl.add(top);
      top.position.y -= 0; // child of the slice: same centre
    }
    // cut face (z = 0): rim strips and sleeve strips, left and right of the bore
    half.add(faceAt(-WHEEL_R, -SLEEVE_R, -WHEEL_H / 2, WHEEL_H / 2, rimCut, 0.0));
    half.add(faceAt(SLEEVE_R, WHEEL_R, -WHEEL_H / 2, WHEEL_H / 2, rimCut, 0.0));
    const cutL = faceAt(-SLEEVE_R, -BORE_R, -WHEEL_H / 2, WHEEL_H / 2, sleeveCut, 0.01);
    const cutR = faceAt(BORE_R, SLEEVE_R, -WHEEL_H / 2, WHEEL_H / 2, sleeveCut, 0.01);
    half.add(cutL, cutR);
    // the notch, where it is cut: a black slot in place of the sleeve strip
    const slotL = faceAt(-SLEEVE_R, -BORE_R, -WHEEL_H / 2, WHEEL_H / 2, slotMat, 0.008);
    const slotR = faceAt(BORE_R, SLEEVE_R, -WHEEL_H / 2, WHEEL_H / 2, slotMat, 0.008);
    half.add(slotL, slotR);
    half.visible = false;
    wheels.push({ group, full, half, slices, cutL, cutR, slotL, slotR });
  }

  return { renderer, scene, camera, lock, bodyFull, bodyCut, wheels, shackle, lugs, lugMats, lid, glow, gold, coins };
}

/** World angle (theta from +z towards +x) of wheel i's notch when it shows `digit`: at the code it faces -x. */
export const notchTheta = (digit: number, code: number) => (3 * Math.PI) / 2 + ((digit - code) * 2 * Math.PI) / 10;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const notchNear = (theta: number, at: number) => Math.abs(wrap(theta - at)) < NOTCH_HALF;
