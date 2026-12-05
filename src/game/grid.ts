// Tile arithmetic for the town. Pure: no Phaser, no DOM.

export type Dir = 'up' | 'down' | 'left' | 'right';
export interface Point { x: number; y: number }

export const SCREEN = { w: 240, h: 160, tile: 16 } as const;
/** The narrowest view of the town a small phone is given, in game pixels. */
const NARROWEST = 160;
/** The tallest such a view grows, and the room it leaves the controls before it does. */
const TALLEST = 192, SPARE = 40;

const DELTA: Record<Dir, Point> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
export const DIRS = Object.keys(DELTA) as Dir[];

export function step(pos: Point, dir: Dir): Point {
  return { x: pos.x + DELTA[dir].x, y: pos.y + DELTA[dir].y };
}

export function facingTile(pos: Point, dir: Dir): Point {
  return step(pos, dir);
}

/** The direction from one tile to a neighbour, or null if they are not side by side. */
export function dirTo(from: Point, to: Point): Dir | null {
  return DIRS.find((d) => from.x + DELTA[d].x === to.x && from.y + DELTA[d].y === to.y) ?? null;
}

export function canEnter(solid: boolean[][], npcs: Point[], x: number, y: number): boolean {
  return solid[y]?.[x] === false && !npcs.some((n) => n.x === x && n.y === y);
}

/** Shortest walk, as the tiles to step on in order. Empty when already there, null when there is no way. */
export function findPath(solid: boolean[][], npcs: Point[], from: Point, to: Point): Point[] | null {
  if (from.x === to.x && from.y === to.y) return [];
  if (!canEnter(solid, npcs, to.x, to.y)) return null;
  const key = (p: Point) => `${p.x},${p.y}`;
  const cameFrom = new Map<string, Point>([[key(from), from]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!;
    for (const d of DIRS) {
      const next = step(at, d);
      if (cameFrom.has(key(next)) || !canEnter(solid, npcs, next.x, next.y)) continue;
      cameFrom.set(key(next), at);
      if (next.x === to.x && next.y === to.y) {
        const path: Point[] = [];
        for (let p = next; key(p) !== key(from); p = cameFrom.get(key(p))!) path.unshift(p);
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/** The largest whole-number scale of the 240x160 window that fits the space, never below 1. */
export function fitZoom(width: number, height: number): number {
  return Math.max(1, Math.floor(Math.min(width / SCREEN.w, height / SCREEN.h)));
}

export interface View { zoom: number; w: number; h: number }

/**
 * The scale and size of the town window. Where the full window would only fit at 1x, the town is
 * doubled (or more) instead and the camera shows fewer tiles across.
 */
export function fitView(width: number, height: number): View {
  const zoom = fitZoom(width, height);
  const narrow = Math.floor(Math.min(width / NARROWEST, height / SCREEN.h));
  if (zoom >= 2 || narrow < 2) return { zoom, w: SCREEN.w, h: SCREEN.h };
  const w = Math.min(SCREEN.w, Math.floor(width / narrow / 2) * 2);
  const rows = Math.floor((height - SPARE) / narrow / 2) * 2;
  return { zoom: narrow, w, h: Math.min(TALLEST, Math.max(SCREEN.h, rows)) };
}
