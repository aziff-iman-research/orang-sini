import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { layout as admissions } from '../../maps/admissions.layout.ts';
import { layout as hostel } from '../../maps/hostel.layout.ts';
import { layout as kopitiam } from '../../maps/kopitiam.layout.ts';
import { layout, type Layout } from '../../maps/slice.layout.ts';
import { buildMap, MAP_IDS, serialiseMap } from '../../tools/build-map.ts';
import { canEnter, DIRS, findPath, step, type Dir, type Point } from '../../src/game/grid.ts';
import { layerData, solidGrid, spawnOf } from '../../src/game/map.ts';
import type { World } from '../../src/content/types.ts';
import town from '../../content/town.json';
import worldJson from '../../content/world.json';

const ROOT = join(import.meta.dirname, '../..');
const atlas = JSON.parse(readFileSync(join(ROOT, 'public/assets/atlas.json'), 'utf8')) as { tiles: Record<string, number> };
const map = buildMap(layout, atlas);
const layer = (name: string) => map.layers.find((l) => l.name === name)!;
const npcs = town.npcs.filter((n) => n.map === 'slice');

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

  test('a doorway under an object is an error', () => {
    expect(() => buildMap({ ...layout, doorways: [{ x: 3, y: 9, tile: 'exit_mat' }] }, atlas)).toThrow(/covered/);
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

const world = worldJson as World;
const LAYOUTS: Record<(typeof MAP_IDS)[number], Layout> = { slice: layout, kopitiam, hostel, admissions };
const built = new Map(MAP_IDS.map((id) => [id as string, buildMap(LAYOUTS[id], atlas)]));
const mapOf = (id: string) => {
  const found = built.get(id);
  if (!found) throw new Error(`no map called ${id}`);
  return found;
};
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const on = <T extends { map: string }>(list: T[], id: string) => list.filter((s) => s.map === id);
const interviews = (id: string) => on(town.npcs, id);
const isDoor = (id: string, p: Point) => on(world.doors, id).some((d) => same(d, p));
const inBounds = (id: string, p: Point) => p.x >= 0 && p.y >= 0 && p.x < mapOf(id).width && p.y < mapOf(id).height;
const open = (id: string, p: Point) => canEnter(solidGrid(mapOf(id)), [], p.x, p.y);

describe.each([...MAP_IDS])('map %s', (id) => {
  test('public file is what the layout builds today', () => {
    expect(readFileSync(join(ROOT, `public/maps/${id}.json`), 'utf8')).toBe(serialiseMap(mapOf(id)));
  });

  test('has ground everywhere and a spawn on open ground', () => {
    expect(layerData(mapOf(id), 'ground').every((g) => g > 0)).toBe(true);
    expect(open(id, spawnOf(mapOf(id)))).toBe(true);
    expect(isDoor(id, spawnOf(mapOf(id)))).toBe(false);
  });

  test('every doorway in the layout has a door in world.json, and the other way round', () => {
    const key = (p: Point) => `${p.x},${p.y}`;
    expect(on(world.doors, id).map(key).sort()).toEqual((LAYOUTS[id].doorways ?? []).map(key).sort());
  });

  // From the spawn and from every place a door puts the player down.
  const starts: Point[] = [spawnOf(mapOf(id)), ...world.doors.filter((d) => d.to.map === id).map((d) => d.to)];
  test.each(starts.map((s) => [s.x, s.y]))('from %i,%i everyone and everything can be reached', (x, y) => {
    const solid = solidGrid(mapOf(id));
    const bodies: Point[] = [...on(world.people, id), ...on(world.things, id), ...interviews(id)];
    const doors = on(world.doors, id);
    const walk = (to: Point, except?: Point) =>
      findPath(solid, [...bodies, ...doors.filter((d) => d !== except)], { x, y }, to);
    for (const target of bodies) {
      const sides = DIRS.map((d) => step(target, d)).filter((s) => !isDoor(id, s));
      expect(sides.some((s) => walk(s) !== null), `beside ${target.x},${target.y}`).toBe(true);
    }
    for (const door of doors) expect(walk(door, door), `door ${door.x},${door.y}`).not.toBeNull();
  });
});

describe('world.json', () => {
  const NAMES = {
    people: ['p-job-seeker slice', 'p-bus-traveller slice', 'p-kopitiam-regular kopitiam', 'p-canteen-student hostel',
      'p-dorm-senior hostel', 'p-dancer slice', 'p-contact slice', 'v-shopper-1 slice', 'v-shopper-2 slice',
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => `v-stall-${n} slice`)],
    things: ['t-hall-board slice', 't-kiosk-screen slice', 't-hostel-board hostel', 't-festival-poster kopitiam',
      't-pamphlets admissions', 't-newspaper kopitiam', 't-stall-sign slice', 't-quiet-note kopitiam',
      't-court-signup slice', 't-timetable slice', 't-counter admissions'],
    animals: ['a-cat-stall slice', 'a-cat-kopitiam kopitiam', 'a-cat-hostel slice', 'a-dog slice', 'a-chicken-1 slice',
      'a-chicken-2 slice', 'a-mynah-1 slice', 'a-mynah-2 slice'],
  };

  test.each(['people', 'things', 'animals'] as const)('has every one of the %s on its map', (kind) => {
    expect(world[kind].map((s) => `${s.id} ${s.map}`).sort()).toEqual([...NAMES[kind]].sort());
  });

  test('every spot is in bounds on its map', () => {
    for (const s of [...world.doors, ...world.doors.map((d) => d.to), ...world.people, ...world.things, ...world.animals]) {
      expect(inBounds(s.map, s), `${s.map} ${s.x},${s.y}`).toBe(true);
    }
  });

  test('people, animals and doors are on walkable tiles', () => {
    for (const s of [...world.people.filter((p) => !p.behind), ...world.animals, ...world.doors, ...world.doors.map((d) => d.to)]) {
      expect(open(s.map, s), `${s.map} ${s.x},${s.y}`).toBe(true);
    }
  });

  test('every night market stall has its holder behind the counter', () => {
    const behind = world.people.filter((p) => p.behind);
    const stalls = layout.objects.filter((o) => o.rows[0]?.[0]?.startsWith('awning_'));
    expect(behind.map((p) => `${p.x},${p.y}`).sort()).toEqual(stalls.map((s) => `${s.x + 1},${s.y + 1}`).sort());
    for (const p of behind) expect(open(p.map, p), p.id).toBe(false);
  });

  test('every thing is a solid tile or has an object drawn on it', () => {
    for (const t of world.things) {
      const m = mapOf(t.map);
      const drawn = layerData(m, 'objects')[t.y * m.width + t.x] !== 0;
      expect(drawn || !open(t.map, t), t.id).toBe(true);
    }
  });

  test('no two people or things share a tile, and none stands on the interview people', () => {
    const all = [...world.people, ...world.things, ...world.animals, ...town.npcs];
    expect(new Set(all.map((s) => `${s.map} ${s.x},${s.y}`)).size).toBe(all.length);
  });

  test('nothing is on or beside a door', () => {
    for (const s of [...world.people, ...world.things, ...world.animals, ...town.npcs]) {
      for (const p of [s, ...DIRS.map((d: Dir) => step(s, d))]) expect(isDoor(s.map, p), `${s.map} ${s.x},${s.y}`).toBe(false);
    }
  });

  test('every door arrives off a door and leads somewhere with a door back', () => {
    for (const d of world.doors) {
      expect(isDoor(d.to.map, d.to), `${d.map} ${d.x},${d.y}`).toBe(false);
      expect(on(world.doors, d.to.map).some((back) => back.to.map === d.map), `${d.to.map} back to ${d.map}`).toBe(true);
    }
  });

  test('leaving by the door beside the arrival leads back to where one came in', () => {
    for (const d of world.doors) {
      const returns = on(world.doors, d.to.map).filter((back) => DIRS.some((dir) => same(step(d.to, dir), back)));
      expect(returns).toHaveLength(1);
      const home = returns[0]!.to;
      expect(DIRS.some((dir) => same(step(home, dir), d)), `${d.map} ${d.x},${d.y}`).toBe(true);
    }
  });

  test('animals and passers-by leave the way to the first interview clear', () => {
    const taken = [...world.people, ...world.things, ...world.animals].filter((s) => s.map === 'slice');
    for (const p of [{ x: 11, y: 24 }, { x: 10, y: 24 }, { x: 9, y: 24 }]) expect(taken.some((s) => same(s, p))).toBe(false);
  });

  test('roaming matches the animal', () => {
    const roam: Record<string, number[]> = { dog: [0], cat_orange: [1, 2], cat_black: [1, 2], cat_white: [1, 2], chicken: [1, 2], mynah: [1] };
    for (const a of world.animals) expect(roam[a.sprite], a.id).toContain(a.roam);
  });
});

describe.each([...MAP_IDS])('thoughts on %s', (id) => {
  const spots = on(world.thoughts ?? [], id);

  test('each is a thing in the way, clear of people and notices, and can be stood beside', () => {
    expect(spots.length).toBeGreaterThan(0);
    const solid = solidGrid(mapOf(id));
    const bodies: Point[] = [...on(world.people, id), ...on(world.things, id), ...interviews(id)];
    for (const spot of spots) {
      const m = mapOf(id);
      expect(layerData(m, 'objects')[spot.y * m.width + spot.x] !== 0 || !open(id, spot), `${spot.id} ${spot.x},${spot.y}`).toBe(true);
      expect(open(id, spot), `${spot.id} ${spot.x},${spot.y} can be walked over`).toBe(false);
      expect(bodies.some((b) => same(b, spot)), `${spot.id} ${spot.x},${spot.y} is taken`).toBe(false);
    }
    for (const name of new Set(spots.map((s) => s.id))) {
      const reachable = spots.filter((s) => s.id === name).some((spot) => DIRS.map((d) => step(spot, d))
        .some((p) => !isDoor(id, p) && findPath(solid, [...bodies, ...on(world.doors, id)], spawnOf(mapOf(id)), p) !== null));
      expect(reachable, name).toBe(true);
    }
  });
});
