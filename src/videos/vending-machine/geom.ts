// Geometry shared by the sim (sims/vending-machine.ts) and the scene (scene.ts). No imports: the sim runs in node.
// World units: x right, y up, z toward the camera; floor at y = 0, the machine's front at z = FRONT.
export const BODY = { w: 26, h: 50, d: 18 };
export const FRONT = BODY.d / 2;
export const WIN = { x0: -12, x1: 4, y0: 14, y1: 45 };
export const ROW_Y = [40.5, 33, 25.5, 18]; // rows A-D: the shelf top under each spiral
export const SHELF_FRONT = 5.4; // the spirals and shelves stop here; the gap in front is where bags fall
export const COL_X = [-10, -6, -2, 2];
export const SPIRAL_R = 1.6, SPIRAL_PITCH = 2.6, SPIRAL_Z0 = -7.5, SPIRAL_TURNS = 5;
export const BAG_H = 4.6; // a bag's height (crimp to crimp)
/** z of a bag's centre in slot s (0 = back, 4 = front; 4.6 = hanging over the edge) */
export const slotZ = (s: number) => SPIRAL_Z0 + 1.3 + s * SPIRAL_PITCH;
export const B4 = { row: 1, col: 2 }; // the stuck slot, "B3" on the keypad (named B4 in code)
export const BIN_Y = 7.4; // a bag lying in the pick-up bin

// the control panel (right of the window) and the coin checker behind its plate
export const PX0 = WIN.x1 + 1.2, PX1 = BODY.w / 2, PCX = (PX0 + PX1) / 2, PW = PX1 - PX0;
export const MECH_Z = 6.6; // the coins' plane; DEEP_Z is the reject path behind the rails
export const DEEP_Z = MECH_Z - 0.9;
export const COIN_R = 0.85;
export const MECH = {
  entry: [6.6, 35.6] as const, // the coin drops in under the slot
  rail1: { a: [6.4, 32.0] as const, b: [11.2, 30.2] as const }, // down-right, with the SIZE gap in it
  gapAt: 0.45,
  wallR: 12.0,
  rail2: { a: [11.2, 27.8] as const, b: [6.6, 26.0] as const }, // down-left, past the MAGNET
  magnetAt: 0.5,
  wallL: 5.8,
  cradle: [8.4, 22.6] as const, // WEIGHT: a balance; a real coin tips its left end down to CASH
  cradleHalf: 2.3,
  cradleRest: -0.1, cradleTip: 0.42,
  slide: { a: [7.6, 21.0] as const, b: [11.4, 19.2] as const }, // the red reject slide under the cradle (deep)
  cash: [6.6, 16.2] as const,
  ret: [11.4, 16.6] as const,
};
export const CUP = [PCX + 0.4, 10.6, FRONT + 0.8] as const; // the return cup on the front, under the window
export const SLOT = [6.9, 38.6, FRONT + 0.9] as const; // the coin slot on the front, above where rail 1 starts
export const PWIN = { x0: PX0 + 0.7, x1: PX1 - 0.7, y0: 14.2, y1: 36.4 }; // the see-through window over the checker
export const railPoint = (r: { a: readonly number[]; b: readonly number[] }, t: number) =>
  [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1] + (r.b[1] - r.a[1]) * t] as const;
