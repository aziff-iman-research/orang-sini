import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { layout } from '../../maps/slice.layout.ts';
import { buildMap, serialiseMap } from '../../tools/build-map.ts';
import { canEnter, findPath, step, type Dir } from '../../src/game/grid.ts';
import { solidGrid, spawnOf } from '../../src/game/map.ts';
import town from '../../content/town.json';

const ROOT = join(import.meta.dirname, '../..');
const atlas = JSON.parse(readFileSync(join(ROOT, 'public/assets/atlas.json'), 'utf8')) as { tiles: Record<string, number> };
const map = buildMap(layout, atlas);
const layer = (name: string) => map.layers.find((l) => l.name === name)!;
const npcs = town.npcs;

describe('map file', () => {
  test('is 40 by 30 tiles of 16 pixels in three layers', () => {
    expect([map.width, map.height, map.tilewidth, map.tileheight]).toEqual([40, 30, 16, 16]);
    expect(map.layers.map((l) => l.name)).toEqual(['ground', 'objects', 'solid']);
    for (const l of map.layers) expect(l.data).toHaveLength(40 * 30);
  });

  test('every tile index exists in atlas.json', () => {
    const known = new Set(Object.values(atlas.tiles));
    for (const l of map.layers) {
      for (const gid of l.data) if (gid !== 0) expect(known.has(gid - map.tilesets[0]!.firstgid), `${l.name} ${gid}`).toBe(true);
    }
  });

  test('every tile has ground under it', () => expect(layer('ground').data.every((g) => g > 0)).toBe(true));

  test('an unknown tile name is an error, not a hole in the map', () => {
    expect(() => buildMap({ ...layout, objects: [{ x: 0, y: 0, rows: [['no_such_tile']] }] }, atlas)).toThrow(/no_such_tile/);
  });

  test('public/maps/slice.json is what the layout builds today', () => {
    expect(readFileSync(join(ROOT, 'public/maps/slice.json'), 'utf8')).toBe(serialiseMap(map));
  });
});

describe('the town can be walked', () => {
  const solid = solidGrid(map);
  const spawn = spawnOf(map);

  test('the player starts on open ground', () => expect(canEnter(solid, npcs, spawn.x, spawn.y)).toBe(true));

  test.each(npcs)('$voiceId stands on open ground and can be reached', (npc) => {
    expect(canEnter(solid, [], npc.x, npc.y)).toBe(true);
    const sides = (['up', 'down', 'left', 'right'] as Dir[]).map((d) => step(npc, d));
    expect(sides.some((s) => findPath(solid, npcs, spawn, s) !== null)).toBe(true);
  });

  test('the road joins the south half to the north half', () => {
    expect(findPath(solid, npcs, spawn, { x: 19, y: 8 })).not.toBeNull();
  });

  test('the people never block each other off', () => {
    for (const npc of npcs) {
      const others = npcs.filter((n) => n !== npc);
      const sides = (['up', 'down', 'left', 'right'] as Dir[]).map((d) => step(npc, d));
      expect(sides.filter((s) => canEnter(solid, others, s.x, s.y)).length).toBeGreaterThanOrEqual(2);
    }
  });
});
