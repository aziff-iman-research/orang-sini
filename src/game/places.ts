// What is where on each map, from content/world.json: pure lookups, no Phaser.
import type { World } from '../content/types.ts';
import { DIRS, findPath, step, type Dir, type Point } from './grid.ts';

export const MAPS = ['slice', 'kopitiam', 'hostel', 'admissions'] as const;
export type MapId = (typeof MAPS)[number];
export const isMap = (id: string): id is MapId => (MAPS as readonly string[]).includes(id);

export type Kind = 'meet' | 'person' | 'thing' | 'animal' | 'thought';
export interface Target extends Point { kind: Kind; id: string }
export type Door = World['doors'][number];

export const doorAt = (doors: Door[], at: Point): Door | undefined => doors.find((d) => d.x === at.x && d.y === at.y);

/** A walk that never passes through a doorway on its way somewhere else. */
export function route(solid: boolean[][], blockers: Point[], doors: Door[], from: Point, to: Point): Point[] | null {
  return findPath(solid, [...blockers, ...doors.filter((d) => d.x !== to.x || d.y !== to.y)], from, to);
}

/**
 * Who or what the action button means: whatever is faced, otherwise whatever is beside, people before
 * things. Animals move about by themselves, so one only counts when nobody and nothing else is near.
 */
export function targetBeside(targets: Target[], at: Point, facing: Dir): Target | undefined {
  const rank: Kind[] = ['meet', 'person', 'thing', 'animal', 'thought'];
  const on = (p: Point) => targets.filter((t) => t.x === p.x && t.y === p.y)
    .sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind))[0];
  const ahead = on(step(at, facing));
  if (ahead && ahead.kind !== 'animal') return ahead;
  return DIRS.map((d) => on(step(at, d))).filter((t) => t !== undefined)
    .sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind))[0];
}

/** How far to push the camera's bounds so a room smaller than the window sits in its middle. */
export function bounds(mapSize: number, viewSize: number): { start: number; size: number } {
  return mapSize >= viewSize ? { start: 0, size: mapSize } : { start: -Math.floor((viewSize - mapSize) / 2), size: viewSize };
}
