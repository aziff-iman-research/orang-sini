/** `npm run map`: turns each maps/<id>.layout.ts into the Tiled-format public/maps/<id>.json. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Layout } from '../maps/slice.layout.ts';
import type { TiledLayer, TiledMap } from '../src/game/map.ts';

export interface TileAtlas { tiles: Record<string, number> }

export const MAP_IDS = ['slice', 'kopitiam', 'hostel', 'admissions'] as const;

const FIRST_GID = 1, TILE = 16, SHEET_COLUMNS = 16;

export function buildMap(layout: Layout, atlas: TileAtlas): TiledMap {
  const height = layout.ground.length;
  const width = layout.ground[0]!.length;
  const gid = (name: string): number => {
    const index = atlas.tiles[name];
    if (index === undefined) throw new Error(`no tile called ${name} in atlas.json`);
    return index + FIRST_GID;
  };
  const ground = layout.ground.flatMap((row, y) => {
    if (row.length !== width) throw new Error(`ground row ${y} is ${row.length} wide, not ${width}`);
    return [...row].map((char) => {
      const name = layout.legend[char];
      if (!name) throw new Error(`ground row ${y}: nothing in the legend for "${char}"`);
      return gid(name);
    });
  });
  const objects = new Array<number>(width * height).fill(0);
  const solid = new Array<number>(width * height).fill(0);
  const marker = FIRST_GID; // any tile: the solid layer is never drawn
  for (const stamp of layout.objects) {
    stamp.rows.forEach((row, j) => row.forEach((name, i) => {
      if (name === null) return;
      const x = stamp.x + i, y = stamp.y + j;
      if (x < 0 || x >= width || y < 0 || y >= height) throw new Error(`${name} at ${x},${y} is off the map`);
      const at = y * width + x;
      if (objects[at]) throw new Error(`${name} at ${x},${y} lands on another object`);
      objects[at] = gid(name);
      // The bottom `solidRows` of a stamp block the way; anything above them hangs overhead.
      if (j >= stamp.rows.length - (stamp.solidRows ?? stamp.rows.length)) solid[at] = marker;
    }));
  }
  for (const { x, y, tile } of layout.doorways ?? []) {
    if (x < 0 || x >= width || y < 0 || y >= height) throw new Error(`${tile} at ${x},${y} is off the map`);
    const at = y * width + x;
    if (objects[at]) throw new Error(`the doorway at ${x},${y} is covered by an object`);
    // Drawn with the ground and left open: a person on it is never drawn behind it.
    ground[at] = gid(tile);
  }
  const layer = (id: number, name: string, data: number[], visible = true): TiledLayer =>
    ({ id, name, type: 'tilelayer', data, width, height, x: 0, y: 0, opacity: 1, visible });
  const tilecount = Object.keys(atlas.tiles).length;
  const rows = Math.ceil(tilecount / SHEET_COLUMNS);
  return {
    type: 'map', version: '1.10', orientation: 'orthogonal', renderorder: 'right-down', infinite: false,
    width, height, tilewidth: TILE, tileheight: TILE, nextlayerid: 4, nextobjectid: 1,
    layers: [layer(1, 'ground', ground), layer(2, 'objects', objects), layer(3, 'solid', solid, false)],
    tilesets: [{
      firstgid: FIRST_GID, name: 'tiles', image: '../assets/tiles.png',
      imagewidth: SHEET_COLUMNS * TILE, imageheight: rows * TILE,
      tilewidth: TILE, tileheight: TILE, columns: SHEET_COLUMNS, tilecount: SHEET_COLUMNS * rows, margin: 0, spacing: 0,
    }],
    properties: [
      { name: 'spawnX', type: 'int', value: layout.spawn.x },
      { name: 'spawnY', type: 'int', value: layout.spawn.y },
      { name: 'spawnFacing', type: 'string', value: layout.spawn.facing },
    ],
  };
}

export const serialiseMap = (map: TiledMap): string => JSON.stringify(map) + '\n';

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const root = join(import.meta.dirname, '..');
  const atlas = JSON.parse(readFileSync(join(root, 'public/assets/atlas.json'), 'utf8')) as TileAtlas;
  mkdirSync(join(root, 'public/maps'), { recursive: true });
  for (const id of MAP_IDS) {
    const { layout } = (await import(`../maps/${id}.layout.ts`)) as { layout: Layout };
    const out = join(root, `public/maps/${id}.json`);
    writeFileSync(out, serialiseMap(buildMap(layout, atlas)));
    console.log(`map written to ${out}`);
  }
}
