/**
 * The shell every interior shares: 15 by 12 tiles, a back wall two tiles tall, side and front
 * walls, and one or two exit mats in the front wall.
 */
import type { Layout, Stamp } from './slice.layout.ts';

export const ROOM = { w: 15, h: 12 } as const;

export const one = (name: string, x: number, y: number): Stamp => ({ x, y, rows: [[name]] });
export const row = (x: number, y: number, ...names: string[]): Stamp => ({ x, y, rows: [names] });
export const tall = (x: number, y: number, ...names: string[]): Stamp => ({ x, y, rows: names.map((n) => [n]) });

export interface Fitting { x: number; rows: string[][] }

interface Room {
  theme: 'kopi' | 'hostel' | 'office';
  floor: string;
  /** Things that take the place of the bare back wall, starting at row 0. */
  wall: Fitting[];
  /** Columns of the exit mats in the front wall. */
  exits: number[];
  furniture: Stamp[];
  spawnX: number;
}

export function room({ theme, floor, wall, exits, furniture, spawnX }: Room): Layout {
  const { w, h } = ROOM;
  const taken = new Set(wall.flatMap((f) => f.rows.flatMap((r, j) => r.map((_, i) => `${f.x + i},${j}`))));
  const shell: Stamp[] = [];
  for (let x = 1; x < w - 1; x++) {
    if (!taken.has(`${x},0`)) shell.push(one(`wall_${theme}_top`, x, 0));
    if (!taken.has(`${x},1`)) shell.push(one(`wall_${theme}`, x, 1));
  }
  for (let y = 0; y < h - 1; y++) shell.push(one('wall_w', 0, y), one('wall_e', w - 1, y));
  shell.push(one('wall_sw', 0, h - 1), one('wall_se', w - 1, h - 1));
  for (let x = 1; x < w - 1; x++) if (!exits.includes(x)) shell.push(one('wall_s', x, h - 1));
  return {
    ground: Array<string>(h).fill('.'.repeat(w)),
    legend: { '.': floor },
    objects: [...shell, ...wall.map((f) => ({ x: f.x, y: 0, rows: f.rows })), ...furniture],
    doorways: exits.map((x) => ({ x, y: h - 1, tile: 'exit_mat' })),
    spawn: { x: spawnX, y: h - 2, facing: 'up' },
  };
}

export const window = (theme: Room['theme'], x: number): Fitting =>
  ({ x, rows: [[`window_${theme}_nw`, `window_${theme}_ne`], [`window_${theme}_sw`, `window_${theme}_se`]] });
