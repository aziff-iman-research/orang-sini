// Reading the Tiled-format map that tools/build-map.ts writes.
import type { Dir, Point } from './grid.ts';

export interface TiledLayer {
  id: number; name: string; type: 'tilelayer'; data: number[]; width: number; height: number;
  x: number; y: number; opacity: number; visible: boolean;
}
export interface TiledMap {
  type: 'map'; version: string; orientation: 'orthogonal'; renderorder: 'right-down'; infinite: false;
  width: number; height: number; tilewidth: number; tileheight: number; nextlayerid: number; nextobjectid: number;
  layers: TiledLayer[];
  tilesets: { firstgid: number; name: string; image: string; imagewidth: number; imageheight: number;
    tilewidth: number; tileheight: number; columns: number; tilecount: number; margin: number; spacing: number }[];
  properties: { name: string; type: 'int' | 'string'; value: number | string }[];
}

export function layerData(map: TiledMap, name: 'ground' | 'objects' | 'solid'): number[] {
  const layer = map.layers.find((l) => l.name === name);
  if (!layer) throw new Error(`map has no ${name} layer`);
  return layer.data;
}

export function solidGrid(map: TiledMap): boolean[][] {
  const data = layerData(map, 'solid');
  return Array.from({ length: map.height }, (_, y) =>
    Array.from({ length: map.width }, (_, x) => data[y * map.width + x] !== 0));
}

export function spawnOf(map: TiledMap): Point & { facing: Dir } {
  const prop = (name: string) => map.properties.find((p) => p.name === name)?.value;
  return { x: Number(prop('spawnX')), y: Number(prop('spawnY')), facing: prop('spawnFacing') as Dir };
}
