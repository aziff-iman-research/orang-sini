import { describe, expect, test } from 'vitest';
import { canEnter, facingTile, findPath, fitView, fitZoom, step } from '../../src/game/grid.ts';

/** '#' is solid. */
const grid = (rows: string[]) => rows.map((r) => [...r].map((c) => c === '#'));

describe('step and facing', () => {
  test('step up moves one tile up', () => expect(step({ x: 1, y: 1 }, 'up')).toEqual({ x: 1, y: 0 }));
  test.each([['down', 1, 2], ['left', 0, 1], ['right', 2, 1]] as const)('step %s', (d, x, y) =>
    expect(step({ x: 1, y: 1 }, d)).toEqual({ x, y }));
  test('the tile faced is one step away', () => expect(facingTile({ x: 2, y: 2 }, 'left')).toEqual({ x: 1, y: 2 }));
});

describe('canEnter', () => {
  const solid = grid(['..#', '...']);
  const npcs = [{ x: 1, y: 1 }];
  test('open ground', () => expect(canEnter(solid, npcs, 0, 0)).toBe(true));
  test('solid tile', () => expect(canEnter(solid, npcs, 2, 0)).toBe(false));
  test("an NPC's tile", () => expect(canEnter(solid, npcs, 1, 1)).toBe(false));
  test.each([[-1, 0], [0, -1], [3, 0], [0, 2]])('outside the grid (%i,%i)', (x, y) =>
    expect(canEnter(solid, npcs, x, y)).toBe(false));
});

describe('findPath (tap to walk)', () => {
  const solid = grid(['.....', '.###.', '.....']);
  test('walks round an obstacle, one tile per step', () => {
    const path = findPath(solid, [], { x: 0, y: 1 }, { x: 4, y: 1 })!;
    expect(path).toHaveLength(6);
    expect(path.at(-1)).toEqual({ x: 4, y: 1 });
    let at = { x: 0, y: 1 };
    for (const p of path) {
      expect(Math.abs(p.x - at.x) + Math.abs(p.y - at.y)).toBe(1);
      expect(canEnter(solid, [], p.x, p.y)).toBe(true);
      at = p;
    }
  });
  test('already there is an empty path', () => expect(findPath(solid, [], { x: 0, y: 0 }, { x: 0, y: 0 })).toEqual([]));
  test('a solid target has no path', () => expect(findPath(solid, [], { x: 0, y: 0 }, { x: 1, y: 1 })).toBeNull());
  test('an NPC blocking the only way means no path', () =>
    expect(findPath(grid(['...']), [{ x: 1, y: 0 }], { x: 0, y: 0 }, { x: 2, y: 0 })).toBeNull());
});

describe('fitZoom', () => {
  test.each([
    [320, 568, 1], [390, 600, 1], [844, 360, 2], [1280, 700, 4], [100, 100, 1],
  ])('%i x %i gives %i', (w, h, z) => expect(fitZoom(w, h)).toBe(z));
});

describe('fitView: a narrow phone shows fewer tiles instead of a smaller town', () => {
  test.each([
    // available width and height -> zoom, logical width and height
    [390, 622, 2, 194, 192], [320, 346, 2, 160, 160], [375, 425, 2, 186, 192], [375, 400, 2, 186, 180],
    [430, 710, 2, 214, 192], [479, 700, 2, 238, 192],
    [480, 700, 2, 240, 160], [768, 802, 3, 240, 160], [1280, 768, 4, 240, 160], [844, 358, 2, 240, 160],
  ])('%i x %i gives zoom %i, %i by %i', (width, height, zoom, w, h) =>
    expect(fitView(width, height)).toEqual({ zoom, w, h }));
  test.each([[320, 300], [568, 288], [150, 600]])('%i x %i has no room to double, so the whole window stays', (width, height) =>
    expect(fitView(width, height)).toEqual({ zoom: 1, w: 240, h: 160 }));
});
