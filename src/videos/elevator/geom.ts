// Geometry shared by the sim (sims/elevator.ts) and the scene (scene.ts). No imports: the sim runs in node.
// World units: x right, y up, z toward the camera; the street at y = 0. A glass lift shaft stands against the outside
// of a tower: the car runs between two steel rails, hangs on 4 cables from the motor at the top, and a red rope loop
// (the governor rope) runs from the governor wheel at the top to a pulley at the bottom, one run clamped to the car.
export const FLOOR_Y = [3, 12, 21, 30]; // the car's floor at each landing (ground floor .. 4th)
export const CAR = { w: 9, h: 8.5, d: 7 }; // x -w/2..w/2, z -d/2..d/2, floor at carY
export const RAIL_X = 5.8; // the two rails' blades, either side of the car
export const SHAFT = { x0: -7.2, x1: 14.2, z0: -4.6, z1: 4.6, top: 41 };
export const GOV = { x: 9.8, y: 45.6, r: 2.2 }; // the governor wheel (axis along z), in the machine room
export const PIT = { x: 9.8, y: 2.0, r: 2.2 }; // the tension pulley at the bottom
export const ROPE_Z = 1.8; // the red rope's plane
export const ROPE_A = GOV.x - GOV.r; // the run clamped to the car's lever (x = 7.6)
export const ROPE_B = GOV.x + GOV.r; // the free run (x = 11.4)
export const JAW_Y = GOV.y - GOV.r - 1.2; // the jaw that grabs run A, under the wheel
export const SHEAVE = { y: 44.6, z: -1.0, r: 1.2 }; // the motor's sheave (axis along x), the cables hang off its front
export const CABLE_X = [-1.5, -0.5, 0.5, 1.5];
export const LEVER_PIVOT = { x: 4.0, dy: CAR.h + 0.5 }; // on the car's roof, right side
export const STRIPE = 1.2; // the white stripes on the red rope: one every 1.2 units of travel
