// Color Maze Race (Beat Wars). Four coloured balls race through a snaking maze; a purple flood fills it from the start
// behind them. Plan: docs/plans/color-maze.md.
//
// The motion is real billiard physics, simulated event by event in continuous time:
// - every ball runs in a straight line at the same speed and reflects off walls (angle in = angle out), off convex
//   corners (about the corner's normal) and off the other balls (equal-mass elastic collision, then back to race speed);
// - brick walls crack on every hit and break on the BRICK_HITS-th; the gate opens on the downbeat of bar 1;
// - the flood fills one layer of tiles on its beats, never a tile near a ball and never one that would wall a ball in.
// No snapping: every contact keeps its exact time (the music is a separate techno track, not synced to the hits).
// Time unit: a "tick" = 2.75 frames (a 16th at 163.64 BPM, 30 fps); times are continuous.
//   npx tsx sims/color-maze.ts search [N]   rank seeds
//   npx tsx sims/color-maze.ts [one [SEED]] write public/color-maze/timeline.json (seed 50 by default)
import { mkdirSync, writeFileSync } from "node:fs";

const FPB = 11;
const TPB = 4; // ticks per beat
const BALL_R = Number(process.env.BALL_R ?? 0.22);
const SPEED = Number(process.env.SPEED ?? 0.5); // tiles per tick
const BRICK_HITS = Number(process.env.HITS ?? 4);
const FLOOD_EVERY = Number(process.env.FLOOD ?? 4); // ticks between flood layers (one a beat)
const FLOOD_FROM = Number(process.env.FLOOD_FROM ?? 16); // first layer (tick)
const GAP = Number(process.env.GAP ?? 0.3); // the flood keeps this far (tiles) from a ball's edge
const RACE_TICKS = 16 * 40;

// ---------------------------------------------------------------- the maze (row 0 at the top)
// '#' wall, '.' floor, 'S' start room, 'G' start gate, 'B' brick, 'F' finish pad
const MAP = [
  "##############",
  "#SSSG........#",
  "#SSSG........#",
  "######.###BB##",
  "#...#........#",
  "#.#.#..#..#..#",
  "#.#......#...#",
  "#.####BB####.#",
  "#............#",
  "#..#..#..#...#",
  "#............#",
  "#BB#######...#",
  "#..#.........#",
  "#..#.#####.#.#",
  "#..#.#...#.#.#",
  "#..#...#...#.#",
  "#..#########.#",
  "#..BB........#",
  "#..#.######..#",
  "#....#....#..#",
  "####.#.##.#..#",
  "#......#.....#",
  "#.###.##.###.#",
  "#FF..........#",
  "#FF..........#",
  "##############",
];
const ROWS = MAP.length, COLS = MAP[0].length;
type Cell = "wall" | "floor" | "gate" | "brick" | "flood" | "finish";
const fresh = (): Cell[][] => MAP.map((r) => [...r].map((ch): Cell =>
  ch === "#" ? "wall" : ch === "G" ? "gate" : ch === "B" ? "brick" : ch === "F" ? "finish" : "floor"));
let grid = fresh();
const solid = (r: number, c: number) => r < 0 || c < 0 || r >= ROWS || c >= COLS ||
  grid[r][c] === "wall" || grid[r][c] === "gate" || grid[r][c] === "brick" || grid[r][c] === "flood";

// ---------------------------------------------------------------- vectors (x = column, y = row, in tiles)
type V = { x: number; y: number };
const add = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a: V, k: number): V => ({ x: a.x * k, y: a.y * k });
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y;
const len = (a: V) => Math.hypot(a.x, a.y);
const unit = (a: V): V => { const l = len(a); if (!(l > 1e-12)) throw new Error("zero vector"); return mul(a, 1 / l); };
const reflect = (d: V, n: V): V => sub(d, mul(n, 2 * dot(d, n)));

/** First thing a ball at p moving along unit d touches: distance, normal, tile, or the finish line. */
type Hit = { dist: number; n: V; r: number; c: number; kind: "wall" | "finish" };
function cast(p: V, d: V): Hit {
  let best: Hit = { dist: Infinity, n: { x: 0, y: 0 }, r: -1, c: -1, kind: "wall" };
  const tryHit = (dist: number, n: V, r: number, c: number, kind: Hit["kind"] = "wall") => {
    if (dist > -1e-7 && dist < best.dist && dot(d, n) < -1e-9) best = { dist: Math.max(0, dist), n, r, c, kind };
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (grid[r][c] === "finish") {
      // the finish line: the ball's centre crossing into the pad from an open tile
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS || grid[nr][nc] === "finish" || solid(nr, nc)) continue;
        const dv = dc ? d.x : d.y, pv = dc ? p.x : p.y;
        if (Math.abs(dv) < 1e-12) continue;
        const at = dc ? (dc > 0 ? c + 1 : c) : (dr > 0 ? r + 1 : r);
        const t = (at - pv) / dv;
        const q = add(p, mul(d, t));
        const along = dc ? q.y : q.x, lo = dc ? r : c;
        if (along >= lo && along <= lo + 1) tryHit(t, { x: dc, y: dr }, r, c, "finish");
      }
      continue;
    }
    if (!solid(r, c)) continue;
    // exposed edges, pushed out by the radius
    const edges: [boolean, V, number, "x" | "y", number, number][] = [
      [!solid(r - 1, c), { x: 0, y: -1 }, r - BALL_R, "y", c, c + 1],
      [!solid(r + 1, c), { x: 0, y: 1 }, r + 1 + BALL_R, "y", c, c + 1],
      [!solid(r, c - 1), { x: -1, y: 0 }, c - BALL_R, "x", r, r + 1],
      [!solid(r, c + 1), { x: 1, y: 0 }, c + 1 + BALL_R, "x", r, r + 1],
    ];
    for (const [open, n, at, axis, lo, hi] of edges) {
      if (!open) continue;
      const dv = axis === "y" ? d.y : d.x, pv = axis === "y" ? p.y : p.x;
      if (Math.abs(dv) < 1e-12) continue;
      const t = (at - pv) / dv;
      const q = add(p, mul(d, t));
      const along = axis === "y" ? q.x : q.y;
      if (along >= lo && along <= hi) tryHit(t, n, r, c);
    }
    // convex corners (the three other tiles around the grid vertex are open)
    for (const [dr, dc] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const vr = r + dr, vc = c + dc;
      const around = [[vr - 1, vc - 1], [vr - 1, vc], [vr, vc - 1], [vr, vc]].filter(([a, b]) => solid(a, b)).length;
      if (around !== 1) continue;
      const v: V = { x: vc, y: vr };
      const m = sub(p, v);
      const b = dot(m, d), cc = dot(m, m) - BALL_R * BALL_R;
      const disc = b * b - cc;
      if (disc < 0) continue;
      const t = -b - Math.sqrt(disc);
      const q = add(p, mul(d, t));
      tryHit(t, unit(sub(q, v)), r, c);
    }
  }
  return best;
}

/** Can a ball at p still reach the finish through open tiles (floor, gate and brick count: a brick can break)? */
function reachesFinish(p: V) {
  const seen = new Set<number>();
  const q: [number, number][] = [[Math.floor(p.y), Math.floor(p.x)]];
  while (q.length) {
    const [r, c] = q.pop()!;
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS || seen.has(r * COLS + c)) continue;
    if (grid[r][c] === "finish") return true;
    if (grid[r][c] === "wall" || grid[r][c] === "flood") continue;
    seen.add(r * COLS + c);
    q.push([r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]);
  }
  return false;
}

// ---------------------------------------------------------------- the race in continuous time
const NAMES = ["red", "blue", "yellow", "green"] as const;
type Name = (typeof NAMES)[number];
type Kind = "wall" | "corner" | "ball" | "brick" | "brick-break" | "flood" | "finish";
type Ball = { name: Name; p: V; d: V; home: number | null; place: number | null };
type RawEv = { time: number; kind: Kind; ball: Name; with?: Name; at: V; tile?: [number, number]; left?: number };
type WorldEv = { time: number; kind: "gate" | "flood" | "brick-break"; tiles: [number, number][] };
const START: Record<Name, V> = { red: { x: 1.5, y: 1.5 }, blue: { x: 2.75, y: 1.45 }, yellow: { x: 1.6, y: 2.55 }, green: { x: 2.85, y: 2.5 } };

function race(seed: number) {
  grid = fresh();
  const brickHits = new Map<number, number>(); // brick wall (its row) -> hits
  let s = seed >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const balls: Ball[] = NAMES.map((name) => {
    const a = (rnd() * 2 - 1) * 1.1 + (rnd() < 0.5 ? 0 : Math.PI); // never close to straight up or down
    return { name, p: { ...START[name] }, d: { x: Math.cos(a), y: Math.sin(a) }, home: null, place: null };
  });
  const evs: RawEv[] = [];
  const world: WorldEv[] = [{ time: 0, kind: "gate", tiles: [] }];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === "gate") grid[r][c] = "floor", world[0].tiles.push([r, c]);
  let now = 0, places = 0, steps = 0, nextFlood = FLOOD_FROM;
  const live = () => balls.filter((b) => b.home === null);

  while (now < RACE_TICKS && live().length && steps++ < 100000) {
    // the next event: a wall, a pair, or the flood
    let tNext = nextFlood;
    let what: { k: "flood" } | { k: "wall"; b: Ball; h: Hit } | { k: "pair"; a: Ball; b: Ball } = { k: "flood" };
    const L = live();
    for (const b of L) {
      const h = cast(b.p, b.d);
      const t = now + h.dist / SPEED;
      if (t < tNext) tNext = t, what = { k: "wall", b, h };
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const A = L[i], B = L[j];
      const dp = sub(B.p, A.p), dv = mul(sub(B.d, A.d), SPEED);
      const a2 = dot(dv, dv), b2 = 2 * dot(dp, dv), c2 = dot(dp, dp) - (2 * BALL_R) ** 2;
      if (a2 < 1e-12 || b2 >= 0) continue; // not closing in
      const disc = b2 * b2 - 4 * a2 * c2;
      if (disc < 0) continue;
      const dt = Math.max(0, (-b2 - Math.sqrt(disc)) / (2 * a2));
      if (now + dt < tNext) tNext = now + dt, what = { k: "pair", a: A, b: B };
    }
    for (const b of L) {
      b.p = add(b.p, mul(b.d, SPEED * (tNext - now)));
      if (!Number.isFinite(b.p.x + b.p.y)) throw new Error(`seed ${seed}: ${b.name} lost after ${now.toFixed(3)} (${what.k}) last ${JSON.stringify(evs.slice(-4))}`);
    }
    now = tNext;
    if (what.k === "flood") {
      const tiles: [number, number][] = [];
      const first = !world.some((w) => w.kind === "flood");
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (solid(r, c) || grid[r][c] === "finish") continue;
        const next = first ? MAP[r][c] === "S" && c === 1
          : [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].some(([a, b]) => grid[a]?.[b] === "flood");
        if (!next) continue;
        const near = L.some((b) => {
          const qx = Math.max(c, Math.min(c + 1, b.p.x)), qy = Math.max(r, Math.min(r + 1, b.p.y));
          return Math.hypot(b.p.x - qx, b.p.y - qy) < BALL_R + GAP;
        });
        if (!near) tiles.push([r, c]);
      }
      const kept: [number, number][] = [];
      for (const [r, c] of tiles) {
        grid[r][c] = "flood";
        if (L.some((b) => !reachesFinish(b.p))) grid[r][c] = "floor";
        else kept.push([r, c]);
      }
      if (kept.length) world.push({ time: now, kind: "flood", tiles: kept });
      nextFlood += FLOOD_EVERY;
    } else if (what.k === "wall") {
      const { b, h } = what;
      if (h.kind === "finish") {
        b.home = now; b.place = ++places;
        evs.push({ time: now, kind: "finish", ball: b.name, at: { ...b.p } });
        continue;
      }
      const cell = grid[h.r][h.c];
      const corner = Math.abs(h.n.x) > 1e-6 && Math.abs(h.n.y) > 1e-6;
      b.d = unit(reflect(b.d, h.n));
      if (cell === "brick") {
        const k = (brickHits.get(h.r) ?? 0) + 1;
        brickHits.set(h.r, k);
        if (k >= BRICK_HITS) {
          const tiles: [number, number][] = [];
          for (let c = 0; c < COLS; c++) if (grid[h.r][c] === "brick") grid[h.r][c] = "floor", tiles.push([h.r, c]);
          world.push({ time: now, kind: "brick-break", tiles });
          evs.push({ time: now, kind: "brick-break", ball: b.name, at: { ...b.p }, tile: [h.r, h.c] });
        } else evs.push({ time: now, kind: "brick", ball: b.name, at: { ...b.p }, tile: [h.r, h.c], left: BRICK_HITS - k });
      } else evs.push({ time: now, kind: cell === "flood" ? "flood" : corner ? "corner" : "wall", ball: b.name, at: { ...b.p }, tile: [h.r, h.c] });
    } else {
      const { a: A, b: B } = what;
      const n = unit(sub(B.p, A.p));
      const an = dot(A.d, n), bn = dot(B.d, n);
      let na = add(sub(A.d, mul(n, an)), mul(n, bn)), nb = add(sub(B.d, mul(n, bn)), mul(n, an));
      if (len(na) < 0.2) na = mul(n, -1);
      if (len(nb) < 0.2) nb = n;
      A.d = unit(na); B.d = unit(nb);
      // back at race speed they must still part: if not, each one's normal part points away from the other
      if (dot(B.d, n) - dot(A.d, n) < 1e-9) {
        if (dot(A.d, n) > 0) A.d = unit(reflect(A.d, n));
        if (dot(B.d, n) < 0) B.d = unit(reflect(B.d, n));
        if (dot(B.d, n) - dot(A.d, n) < 1e-9) { A.d = mul(n, -1); B.d = n; }
      }
      evs.push({ time: now, kind: "ball", ball: A.name, with: B.name, at: { ...A.p } });
      evs.push({ time: now, kind: "ball", ball: B.name, with: A.name, at: { ...B.p } });
    }
  }
  return { evs, world, balls, steps };
}

// ---------------------------------------------------------------- contacts, exact times
type Ev = { tick: number; kind: Kind; ball: Name; with?: Name; x: number; y: number; tile?: [number, number]; left?: number };
const exact = (evs: RawEv[]): Ev[] => evs.map((e) => ({ tick: +e.time.toFixed(5), kind: e.kind, ball: e.ball, with: e.with,
  x: +e.at.x.toFixed(5), y: +e.at.y.toFixed(5), tile: e.tile, left: e.left }));

// ---------------------------------------------------------------- distance to the finish (for the standings)
function distField(): number[][] {
  const D = MAP.map((r) => [...r].map(() => Infinity));
  const q: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (MAP[r][c] === "F") D[r][c] = 0, q.push([r, c]);
  while (q.length) {
    const [r, c] = q.shift()!;
    for (const [a, b] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (a < 0 || b < 0 || a >= ROWS || b >= COLS || MAP[a][b] === "#" || D[a][b] < Infinity) continue;
      D[a][b] = D[r][c] + 1; q.push([a, b]);
    }
  }
  return D;
}
const D = distField();

/** A ball's position at tick t (quantised): straight runs between its contacts. */
function posAt(evs: Ev[], name: Name, t: number): V {
  let prev: { tick: number; x: number; y: number } = { tick: 0, ...START[name] };
  for (const e of evs) {
    if (e.ball !== name) continue;
    if (e.tick >= t) {
      const k = e.tick === prev.tick ? 1 : (t - prev.tick) / (e.tick - prev.tick);
      return { x: prev.x + (e.x - prev.x) * k, y: prev.y + (e.y - prev.y) * k };
    }
    prev = e;
    if (e.kind === "finish") return { x: e.x, y: e.y };
  }
  return { x: prev.x, y: prev.y };
}

/** Rank a race: a close finish, lead changes, and brick shortcuts that matter (a ball goes through a broken wall and
 * gains places, best of all the winner). */
function score(seed: number) {
  const res = race(seed);
  const q = exact(res.evs);
  const fin = q.filter((e) => e.kind === "finish");
  const homes = fin.map((e) => +e.tick.toFixed(1));
  const win = fin[0]?.tick ?? Infinity;
  const homeTick = (n: Name) => q.find((e) => e.ball === n && e.kind === "finish")?.tick ?? Infinity;
  const place = (t: number) => {
    const ps = NAMES.map((n) => {
      if (t >= homeTick(n)) return { n, d: -1000 + homeTick(n) };
      const p = posAt(q, n, t);
      return { n, d: D[Math.floor(p.y)]?.[Math.floor(p.x)] ?? 99 };
    }).sort((a, b) => a.d - b.d);
    return Object.fromEntries(ps.map((x, i) => [x.n, i])) as Record<Name, number>;
  };
  let leader = "", changes = 0, overlap = 0;
  for (let t = 0; t < Math.min(win, RACE_TICKS); t += 1) {
    const p = place(t), lead = NAMES.find((n) => p[n] === 0)!;
    if (lead !== leader) { if (leader) changes++; leader = lead; }
    const ps = NAMES.filter((n) => t < homeTick(n)).map((n) => posAt(q, n, t));
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (len(sub(ps[i], ps[j])) < 2 * BALL_R - 0.05) overlap++;
  }
  // shortcuts: who passes through each broken wall, and how many places they gain over the next 40 ticks
  const shortcuts: { tick: number; row: number; ball: Name; gain: number }[] = [];
  for (const w of res.world.filter((w) => w.kind === "brick-break")) {
    const tiles = new Set(w.tiles.map(([r, c]) => r * 100 + c));
    for (const n of NAMES) {
      for (let t = w.time; t < Math.min(homeTick(n), RACE_TICKS); t += 0.25) {
        const p = posAt(q, n, t);
        if (!tiles.has(Math.floor(p.y) * 100 + Math.floor(p.x))) continue;
        shortcuts.push({ tick: Math.round(t), row: w.tiles[0][0], ball: n, gain: place(t)[n] - place(t + 40)[n] });
        break;
      }
    }
  }
  const winner = fin[0]?.ball;
  return { seed, winner, homes, win: +win.toFixed(1), gap: +((fin[1]?.tick ?? Infinity) - win).toFixed(1), changes, overlap,
    breaks: res.world.filter((w) => w.kind === "brick-break").map((w) => [w.tiles[0][0], Math.round(w.time)]),
    shortcuts, winnerShortcut: shortcuts.some((s) => s.ball === winner), steps: res.steps };
}

const mode = process.argv[2] ?? "one";
if (mode === "search") {
  const N = Number(process.argv[3] ?? 300);
  for (let seed = 1; seed <= N; seed++) console.log(JSON.stringify(score(seed)));
} else {
  const seed = Number(process.argv[3] ?? 250); // the race the owner sees (picked with "search")
  const res = race(seed);
  const q = exact(res.evs);
  console.log(JSON.stringify(score(seed)));
  const world = res.world.map((w) => ({ ...w, tick: +w.time.toFixed(5) }));
  mkdirSync("public/color-maze", { recursive: true });
  writeFileSync("public/color-maze/timeline.json", JSON.stringify({
    version: 2, fps: 30, bpm: 1800 / FPB, framesPerBeat: FPB, ticksPerBeat: TPB, seed, map: MAP, ballR: BALL_R, speed: SPEED,
    start: START, contacts: q, world, dist: D,
  }));
}
